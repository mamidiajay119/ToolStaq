import { type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServiceRoleClient } from '@/lib/supabase';
import { fetchGitHubReposBatch } from '@/lib/github';
import type { GitHubRepoMetrics } from '@/types/github';

export const dynamic = 'force-dynamic';

const MAX_REPOS_PER_RUN = 150;
const FAILURE_THRESHOLD = 3;

export async function GET(request: NextRequest) {
  // ── Security: verify Cron secret (same pattern as /api/cron/refresh-news) ──
  const authHeader = request.headers.get('authorization');
  const secretParam = request.nextUrl.searchParams.get('secret');
  const cronSecret = process.env.CRON_SECRET;

  if (process.env.NODE_ENV === 'production' && !cronSecret) {
    return Response.json(
      { error: 'CRON_SECRET environment variable is missing' },
      { status: 401 }
    );
  }

  if (cronSecret) {
    const isHeaderValid = authHeader === `Bearer ${cronSecret}`;
    const isParamValid = secretParam === cronSecret;
    if (!isHeaderValid && !isParamValid) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) {
    return Response.json({ error: 'GITHUB_TOKEN not configured' }, { status: 500 });
  }

  const limitParam = Number(request.nextUrl.searchParams.get('limit') || MAX_REPOS_PER_RUN);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), 300)
    : MAX_REPOS_PER_RUN;

  try {
    const client = getServiceRoleClient();

    // ── 1. Fetch oldest synced (or never synced) active repo mappings ────────
    const { data: rows, error: fetchError } = await client
      .from('github_repos')
      .select('id, entity_type, entity_slug, entity_name, repo_full_name, repo_url, verification_method, is_archived, activity_status, consecutive_failures')
      .neq('sync_status', 'unavailable')
      .order('last_synced_at', { ascending: true, nullsFirst: true })
      .limit(limit);

    if (fetchError) throw fetchError;

    const targetRows = (rows ?? []) as Pick<
      GitHubRepoMetrics,
      'id' | 'entity_type' | 'entity_slug' | 'entity_name' | 'repo_full_name' | 'repo_url' | 'verification_method' | 'is_archived' | 'activity_status' | 'consecutive_failures'
    >[];

    if (targetRows.length === 0) {
      return Response.json({
        message: 'No GitHub repositories queued for sync',
        synced: 0,
      });
    }

    // Deduplicate repo_full_name so shared repos (e.g. tool + provider) are queried once
    const uniqueRepos = Array.from(
      new Set(targetRows.map((r) => r.repo_full_name.toLowerCase()))
    );

    // ── 2. Fetch live metrics in batched GitHub GraphQL queries ──────────────
    const { results, rateLimitRemaining, rateLimitResetAt } = await fetchGitHubReposBatch(
      uniqueRepos,
      githubToken
    );

    const byRepo = new Map(results.map((r) => [r.requestedName.toLowerCase(), r]));
    const nowIso = new Date().toISOString();

    let updatedCount = 0;
    let failedCount = 0;
    let unavailableCount = 0;
    const pathsToRevalidate = new Set<string>(['/tools']);

    // ── 3. Persist updates to Supabase in batched upserts (homogeneous shapes) ─
    const okUpsertRows: Record<string, unknown>[] = [];
    const errUpsertRows: Record<string, unknown>[] = [];

    for (const row of targetRows) {
      const res = byRepo.get(row.repo_full_name.toLowerCase());
      if (!res) continue; // skipped due to rate limit guard

      if (res.found) {
        okUpsertRows.push({
          id: row.id,
          entity_type: row.entity_type,
          entity_slug: row.entity_slug,
          entity_name: row.entity_name,
          verification_method: row.verification_method ?? 'manual',
          repo_full_name: res.canonicalFullName ?? row.repo_full_name.toLowerCase(),
          repo_url: res.repoUrl ?? row.repo_url ?? `https://github.com/${row.repo_full_name}`,
          stars: res.stars ?? 0,
          forks: res.forks ?? 0,
          open_issues: res.openIssues ?? 0,
          commits_90d: res.commits90d ?? null,
          pushed_at: res.pushedAt ?? null,
          latest_release_tag: res.latestReleaseTag ?? null,
          latest_release_at: res.latestReleaseAt ?? null,
          latest_release_url: res.latestReleaseUrl ?? null,
          license_spdx: res.licenseSpdx ?? null,
          default_branch: res.defaultBranch ?? null,
          is_archived: Boolean(res.isArchived),
          activity_status: res.activityStatus ?? 'unknown',
          sync_status: 'ok',
          consecutive_failures: 0,
          last_error: null,
          last_synced_at: nowIso,
        });
        updatedCount += 1;
        if (row.entity_type === 'tool') {
          pathsToRevalidate.add(`/tools/${row.entity_slug}`);
        } else if (row.entity_type === 'provider') {
          pathsToRevalidate.add(`/providers/${row.entity_slug}`);
        }
      } else {
        const failures = (row.consecutive_failures ?? 0) + 1;
        const isUnavailable = failures >= FAILURE_THRESHOLD;

        errUpsertRows.push({
          id: row.id,
          entity_type: row.entity_type,
          entity_slug: row.entity_slug,
          entity_name: row.entity_name,
          verification_method: row.verification_method ?? 'manual',
          repo_full_name: row.repo_full_name,
          repo_url: row.repo_url ?? `https://github.com/${row.repo_full_name}`,
          is_archived: Boolean(row.is_archived),
          activity_status: row.activity_status ?? 'unknown',
          sync_status: isUnavailable ? 'unavailable' : 'error',
          consecutive_failures: failures,
          last_error: (res.error || 'NOT_FOUND').slice(0, 250),
          last_synced_at: nowIso,
        });

        if (isUnavailable) unavailableCount += 1;
        else failedCount += 1;
      }
    }

    if (okUpsertRows.length > 0) {
      const { error: upsertErr } = await client
        .from('github_repos')
        .upsert(okUpsertRows, { onConflict: 'id' });
      if (upsertErr) {
        console.error('[cron/sync-github] Batched ok upsert failed:', upsertErr.message);
        throw upsertErr;
      }
    }

    if (errUpsertRows.length > 0) {
      const { error: errUpsertErr } = await client
        .from('github_repos')
        .upsert(errUpsertRows, { onConflict: 'id' });
      if (errUpsertErr) {
        console.error('[cron/sync-github] Batched error upsert failed:', errUpsertErr.message);
        throw errUpsertErr;
      }
    }

    // ── 4. Revalidate affected ISR routes ────────────────────────────────────
    for (const p of pathsToRevalidate) {
      try {
        revalidatePath(p);
      } catch {
        // Ignore revalidation errors in non-ISR contexts
      }
    }

    console.log(
      `[cron/sync-github] Synced ${updatedCount}/${targetRows.length} repos (errors=${failedCount}, unavailable=${unavailableCount}, rateLimitRemaining=${rateLimitRemaining})`
    );

    return Response.json({
      message: 'GitHub metrics sync completed',
      queued: targetRows.length,
      uniqueReposQueried: uniqueRepos.length,
      synced: updatedCount,
      errors: failedCount,
      markedUnavailable: unavailableCount,
      rateLimitRemaining,
      rateLimitResetAt,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : String(err);
    console.error('[cron/sync-github] Error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
