import { type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServiceRoleClient } from '@/lib/supabase';
import { searchHNDiscussionsForTool } from '@/lib/hn';

export const dynamic = 'force-dynamic';

// Sized to stay safely under Cloudflare Workers Free 50-subrequest limit (~40 max)
const DEFAULT_LIMIT = 18;
const MAX_LIMIT = 22;
const CONCURRENCY = 5;
const REFRESH_AGE_DAYS = 14;

interface ToolCandidate {
  slug: string;
  tool_name: string;
  url: string;
  primary_category: string;
  is_recommended: boolean | null;
  is_new: boolean | null;
}

export async function GET(request: NextRequest) {
  // ── Security: verify Cron secret ─────────────────────────────────────────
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

  const singleSlug = request.nextUrl.searchParams.get('slug')?.trim() || null;
  const limitParam = Number(request.nextUrl.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), MAX_LIMIT)
    : DEFAULT_LIMIT;

  try {
    const client = getServiceRoleClient();
    const queue: ToolCandidate[] = [];

    if (singleSlug) {
      // Single-tool on-demand sync (useful for testing or refreshing a specific tool)
      const { data: toolRow, error } = await client
        .from('tools')
        .select('slug, tool_name, url, primary_category, is_recommended, is_new')
        .eq('slug', singleSlug)
        .maybeSingle();

      if (error) throw error;
      if (!toolRow) {
        return Response.json({ error: `Tool not found: ${singleSlug}` }, { status: 404 });
      }
      queue.push(toolRow as ToolCandidate);
    } else {
      // ── 1. Load existing synced slugs ────────────────────────────────────
      const existingSlugs = new Set<string>();
      let offset = 0;
      const step = 1000;
      while (true) {
        const { data: chunk, error } = await client
          .from('tool_hn_discussions')
          .select('tool_slug')
          .range(offset, offset + step - 1);
        if (error) throw error;
        if (!chunk || chunk.length === 0) break;
        for (const r of chunk) existingSlugs.add(r.tool_slug);
        if (chunk.length < step) break;
        offset += step;
      }

      // Priority 1: Tools never searched yet (recommended & new tools first)
      offset = 0;
      while (queue.length < limit) {
        const { data: toolsChunk, error } = await client
          .from('tools')
          .select('slug, tool_name, url, primary_category, is_recommended, is_new')
          .order('is_recommended', { ascending: false, nullsFirst: false })
          .order('is_new', { ascending: false, nullsFirst: false })
          .order('tool_name', { ascending: true })
          .range(offset, offset + 500 - 1);

        if (error) throw error;
        if (!toolsChunk || toolsChunk.length === 0) break;

        for (const t of toolsChunk as ToolCandidate[]) {
          if (!existingSlugs.has(t.slug)) {
            queue.push(t);
            if (queue.length >= limit) break;
          }
        }

        if (toolsChunk.length < 500) break;
        offset += 500;
      }

      // Priority 2: Refresh oldest unpinned/unblocked rows (>14 days)
      if (queue.length < limit) {
        const remaining = limit - queue.length;
        const cutoffIso = new Date(
          Date.now() - REFRESH_AGE_DAYS * 24 * 60 * 60 * 1000
        ).toISOString();

        const { data: staleRows, error: staleErr } = await client
          .from('tool_hn_discussions')
          .select('tool_slug')
          .eq('is_pinned', false)
          .neq('status', 'blocked')
          .lt('last_synced_at', cutoffIso)
          .order('last_synced_at', { ascending: true })
          .limit(remaining);

        if (staleErr) throw staleErr;

        if (staleRows && staleRows.length > 0) {
          const slugs = staleRows.map((r) => r.tool_slug);
          const { data: toolMeta, error: metaErr } = await client
            .from('tools')
            .select('slug, tool_name, url, primary_category, is_recommended, is_new')
            .in('slug', slugs);

          if (metaErr) throw metaErr;

          const bySlug = new Map((toolMeta ?? []).map((t) => [t.slug, t as ToolCandidate]));
          for (const r of staleRows) {
            const t = bySlug.get(r.tool_slug);
            if (t) queue.push(t);
          }
        }
      }
    }

    if (queue.length === 0) {
      return Response.json({
        message: 'All tools are up to date (nothing queued for HN sync)',
        processed: 0,
      });
    }

    // ── 2. Query HN Algolia in small concurrent batches & batch-upsert once ─
    let matched = 0;
    let noMatch = 0;
    let errors = 0;
    const revalidatedPaths: string[] = [];
    const upsertRows: Record<string, unknown>[] = [];
    const errorRows: Record<string, unknown>[] = [];

    for (let i = 0; i < queue.length; i += CONCURRENCY) {
      const batch = queue.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.all(
        batch.map(async (tool) => {
          const nowIso = new Date().toISOString();
          try {
            const { stories, topPoints, totalComments } = await searchHNDiscussionsForTool(tool);

            if (stories.length > 0) {
              return {
                outcome: 'matched' as const,
                slug: tool.slug,
                row: {
                  tool_slug: tool.slug,
                  tool_name: tool.tool_name,
                  stories,
                  story_count: stories.length,
                  top_points: topPoints,
                  total_comments: totalComments,
                  status: 'ok',
                  last_error: null,
                  last_synced_at: nowIso,
                },
              };
            }
            return {
              outcome: 'noMatch' as const,
              slug: tool.slug,
              row: {
                tool_slug: tool.slug,
                tool_name: tool.tool_name,
                stories: [],
                story_count: 0,
                top_points: 0,
                total_comments: 0,
                status: 'none',
                last_error: null,
                last_synced_at: nowIso,
              },
            };
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error(`[cron/sync-hn] Error for ${tool.slug}:`, msg);
            return {
              outcome: 'error' as const,
              slug: tool.slug,
              row: {
                tool_slug: tool.slug,
                tool_name: tool.tool_name,
                status: 'error',
                last_error: msg.slice(0, 250),
                last_synced_at: nowIso,
              },
            };
          }
        })
      );

      for (const r of batchResults) {
        if (r.outcome === 'matched') {
          upsertRows.push(r.row);
          matched += 1;
          revalidatedPaths.push(`/tools/${r.slug}`);
        } else if (r.outcome === 'noMatch') {
          upsertRows.push(r.row);
          noMatch += 1;
        } else {
          errorRows.push(r.row);
          errors += 1;
        }
      }
    }

    if (upsertRows.length > 0) {
      const { error: upsertErr } = await client
        .from('tool_hn_discussions')
        .upsert(upsertRows, { onConflict: 'tool_slug' });
      if (upsertErr) throw upsertErr;
    }

    if (errorRows.length > 0) {
      const { error: errUpsertErr } = await client
        .from('tool_hn_discussions')
        .upsert(errorRows, { onConflict: 'tool_slug' });
      if (errUpsertErr) throw errUpsertErr;
    }

    // ── 3. Revalidate updated tool pages ───────────────────────────────────
    for (const p of revalidatedPaths) {
      try {
        revalidatePath(p);
      } catch {
        // Ignore revalidation errors in non-ISR contexts
      }
    }

    console.log(
      `[cron/sync-hn] Processed ${matched + noMatch + errors}/${queue.length} (matched=${matched}, noMatch=${noMatch}, errors=${errors})`
    );

    return Response.json({
      message: 'Hacker News discussions sync completed',
      queued: queue.length,
      matched,
      noMatch,
      errors,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[cron/sync-hn] Error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
