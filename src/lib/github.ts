import { supabase } from './supabase';
import type {
  GitHubActivityStatus,
  GitHubEntityType,
  GitHubRepoMetrics,
  GitHubRepoSummary,
} from '@/types/github';

const GITHUB_GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';
const DEFAULT_BATCH_SIZE = 30;

// ── Activity Health Classifier ────────────────────────────────

export function classifyActivityStatus(params: {
  isArchived: boolean;
  pushedAt: string | null;
  commits90d: number | null;
}): GitHubActivityStatus {
  if (params.isArchived) return 'archived';
  if (!params.pushedAt) return 'unknown';

  const pushedMs = new Date(params.pushedAt).getTime();
  if (Number.isNaN(pushedMs)) return 'unknown';

  const daysSincePush = (Date.now() - pushedMs) / (1000 * 60 * 60 * 24);
  const commits90d = params.commits90d ?? 0;

  if (daysSincePush <= 30 || commits90d >= 5) return 'active';
  if (daysSincePush <= 180) return 'maintained';
  if (daysSincePush <= 365) return 'stale';
  return 'abandoned';
}

export function getActivityMeta(status: GitHubActivityStatus): {
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeColor: string;
  badgeBorder: string;
  description: string;
} {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        dotColor: '#16a34a',
        badgeBg: 'rgba(22, 163, 74, 0.12)',
        badgeColor: '#15803d',
        badgeBorder: 'rgba(22, 163, 74, 0.28)',
        description: 'Actively developed with recent commits',
      };
    case 'maintained':
      return {
        label: 'Maintained',
        dotColor: '#2563eb',
        badgeBg: 'rgba(37, 99, 235, 0.12)',
        badgeColor: '#1d4ed8',
        badgeBorder: 'rgba(37, 99, 235, 0.28)',
        description: 'Updated within the last 6 months',
      };
    case 'stale':
      return {
        label: 'Stale',
        dotColor: '#d97706',
        badgeBg: 'rgba(217, 119, 6, 0.12)',
        badgeColor: '#b45309',
        badgeBorder: 'rgba(217, 119, 6, 0.28)',
        description: 'No commits in 6–12 months',
      };
    case 'abandoned':
      return {
        label: 'Inactive',
        dotColor: '#dc2626',
        badgeBg: 'rgba(220, 38, 38, 0.12)',
        badgeColor: '#b91c1c',
        badgeBorder: 'rgba(220, 38, 38, 0.28)',
        description: 'No commits in over a year',
      };
    case 'archived':
      return {
        label: 'Archived',
        dotColor: '#6b7280',
        badgeBg: 'rgba(107, 114, 128, 0.14)',
        badgeColor: '#4b5563',
        badgeBorder: 'rgba(107, 114, 128, 0.3)',
        description: 'Read-only archived repository on GitHub',
      };
    default:
      return {
        label: 'Open Source',
        dotColor: '#6b7280',
        badgeBg: 'var(--bg-secondary)',
        badgeColor: 'var(--text-secondary)',
        badgeBorder: 'var(--border-subtle)',
        description: 'Public GitHub repository',
      };
  }
}

// ── Display Formatters ────────────────────────────────────────

export function formatCompactNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return '—';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return 'Unknown';
  const diffDays = Math.max(0, Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears}y ago`;
}

// ── Batched GitHub GraphQL Client ─────────────────────────────

export interface GitHubFetchedRepo {
  requestedName: string;
  found: boolean;
  canonicalFullName?: string;
  repoUrl?: string;
  stars?: number;
  forks?: number;
  openIssues?: number;
  commits90d?: number | null;
  pushedAt?: string | null;
  latestReleaseTag?: string | null;
  latestReleaseAt?: string | null;
  latestReleaseUrl?: string | null;
  licenseSpdx?: string | null;
  defaultBranch?: string | null;
  isArchived?: boolean;
  activityStatus?: GitHubActivityStatus;
  error?: string;
}

interface GraphQLRepoNode {
  nameWithOwner: string;
  url: string;
  stargazerCount: number;
  forkCount: number;
  isArchived: boolean;
  pushedAt: string | null;
  issues: { totalCount: number };
  licenseInfo: { spdxId: string | null } | null;
  latestRelease: {
    tagName: string;
    publishedAt: string | null;
    url: string;
  } | null;
  defaultBranchRef: {
    name: string;
    target: {
      history?: { totalCount: number };
    } | null;
  } | null;
}

interface GraphQLBatchResponse {
  data?: Record<string, GraphQLRepoNode | null> & {
    rateLimit?: {
      remaining: number;
      resetAt: string;
      cost: number;
    };
  };
  errors?: Array<{
    type?: string;
    path?: Array<string | number>;
    message: string;
  }>;
}

function escapeGraphQLString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Fetches live repository metrics for up to ~30 repos in a single GitHub GraphQL call
 * using field aliases. Handles partial NOT_FOUND errors gracefully per repo.
 */
export async function fetchGitHubReposBatch(
  repoFullNames: string[],
  token: string,
  batchSize = DEFAULT_BATCH_SIZE
): Promise<{
  results: GitHubFetchedRepo[];
  rateLimitRemaining: number | null;
  rateLimitResetAt: string | null;
}> {
  const results: GitHubFetchedRepo[] = [];
  let rateLimitRemaining: number | null = null;
  let rateLimitResetAt: string | null = null;

  const since90d = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  for (let i = 0; i < repoFullNames.length; i += batchSize) {
    // Stop early if rate limit is critically low
    if (rateLimitRemaining !== null && rateLimitRemaining < 50) {
      console.warn(`[github] Stopping batch early — rateLimit remaining: ${rateLimitRemaining}`);
      break;
    }

    const chunk = repoFullNames.slice(i, i + batchSize);
    const validEntries: Array<{ alias: string; requested: string; owner: string; name: string }> = [];

    chunk.forEach((fullName, idx) => {
      const [owner, name] = fullName.split('/');
      if (!owner || !name) {
        results.push({
          requestedName: fullName,
          found: false,
          error: 'Invalid repo_full_name format (expected owner/repo)',
        });
        return;
      }
      validEntries.push({ alias: `r${idx}`, requested: fullName, owner, name });
    });

    if (validEntries.length === 0) continue;

    const repoFields = validEntries
      .map(
        ({ alias, owner, name }) => `
        ${alias}: repository(owner: "${escapeGraphQLString(owner)}", name: "${escapeGraphQLString(name)}") {
          nameWithOwner
          url
          stargazerCount
          forkCount
          isArchived
          pushedAt
          issues(states: OPEN) { totalCount }
          licenseInfo { spdxId }
          latestRelease { tagName publishedAt url }
          defaultBranchRef {
            name
            target {
              ... on Commit {
                history(since: $since) { totalCount }
              }
            }
          }
        }`
      )
      .join('\n');

    const query = `
      query SyncRepos($since: GitTimestamp!) {
        rateLimit { remaining resetAt cost }
        ${repoFields}
      }
    `;

    const res = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'ToolStaq-GitHubSync/1.0',
      },
      body: JSON.stringify({ query, variables: { since: since90d } }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 200)}`);
    }

    const json = (await res.json()) as GraphQLBatchResponse;

    if (json.data?.rateLimit) {
      rateLimitRemaining = json.data.rateLimit.remaining;
      rateLimitResetAt = json.data.rateLimit.resetAt;
    }

    // Index GraphQL errors by alias
    const errorByAlias = new Map<string, string>();
    for (const err of json.errors ?? []) {
      const alias = err.path?.[0];
      if (typeof alias === 'string') {
        errorByAlias.set(alias, err.type ? `${err.type}: ${err.message}` : err.message);
      }
    }

    for (const entry of validEntries) {
      const node = json.data?.[entry.alias];
      if (!node) {
        results.push({
          requestedName: entry.requested,
          found: false,
          error: errorByAlias.get(entry.alias) || 'NOT_FOUND',
        });
        continue;
      }

      const commits90d = node.defaultBranchRef?.target?.history?.totalCount ?? null;
      const activityStatus = classifyActivityStatus({
        isArchived: node.isArchived,
        pushedAt: node.pushedAt,
        commits90d,
      });

      results.push({
        requestedName: entry.requested,
        found: true,
        canonicalFullName: node.nameWithOwner.toLowerCase(),
        repoUrl: node.url,
        stars: node.stargazerCount,
        forks: node.forkCount,
        openIssues: node.issues?.totalCount ?? 0,
        commits90d,
        pushedAt: node.pushedAt,
        latestReleaseTag: node.latestRelease?.tagName ?? null,
        latestReleaseAt: node.latestRelease?.publishedAt ?? null,
        latestReleaseUrl: node.latestRelease?.url ?? null,
        licenseSpdx:
          node.licenseInfo?.spdxId && node.licenseInfo.spdxId !== 'NOASSERTION'
            ? node.licenseInfo.spdxId
            : null,
        defaultBranch: node.defaultBranchRef?.name ?? null,
        isArchived: node.isArchived,
        activityStatus,
      });
    }
  }

  return { results, rateLimitRemaining, rateLimitResetAt };
}

// ── Supabase Read Helpers (Safe when table doesn't exist yet) ─

export async function getGitHubMetricsByEntity(
  entityType: GitHubEntityType,
  entitySlug: string
): Promise<GitHubRepoMetrics | null> {
  const { data, error } = await supabase
    .from('github_repos')
    .select('*')
    .eq('entity_type', entityType)
    .eq('entity_slug', entitySlug)
    .eq('sync_status', 'ok')
    .maybeSingle();

  if (error) {
    // Graceful degradation if migration hasn't been applied yet
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error(`[github] Error fetching metrics for ${entityType}/${entitySlug}:`, error.message);
    }
    return null;
  }

  return (data as GitHubRepoMetrics) ?? null;
}

export async function getGitHubToolSummariesMap(): Promise<Record<string, GitHubRepoSummary>> {
  const { data, error } = await supabase
    .from('github_repos')
    .select('entity_slug, repo_full_name, repo_url, stars, activity_status, pushed_at')
    .eq('entity_type', 'tool')
    .eq('sync_status', 'ok');

  if (error) {
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error('[github] Error fetching tool summaries:', error.message);
    }
    return {};
  }

  const map: Record<string, GitHubRepoSummary> = {};
  for (const row of data ?? []) {
    if (typeof row.stars !== 'number') continue;
    map[row.entity_slug] = {
      repo_full_name: row.repo_full_name,
      repo_url: row.repo_url,
      stars: row.stars,
      activity_status: row.activity_status as GitHubActivityStatus,
      pushed_at: row.pushed_at,
    };
  }
  return map;
}
