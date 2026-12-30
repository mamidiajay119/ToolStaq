import { type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServiceRoleClient } from '@/lib/supabase';
import { searchTopToolVideos, YouTubeQuotaError } from '@/lib/youtube';

export const dynamic = 'force-dynamic';

// 80 tools × 101 units = 8,080 units/day (safely under 10,000 free daily YouTube quota)
const DEFAULT_LIMIT = 80;
const MAX_LIMIT = 90;
const REFRESH_AGE_DAYS = 60;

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

  const youtubeApiKey = process.env.YOUTUBE_API_KEY;
  if (!youtubeApiKey) {
    return Response.json({ error: 'YOUTUBE_API_KEY not configured' }, { status: 500 });
  }

  const limitParam = Number(request.nextUrl.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), MAX_LIMIT)
    : DEFAULT_LIMIT;

  try {
    const client = getServiceRoleClient();

    // ── 1. Load existing synced slugs to build a prioritized work queue ──────
    const existingSlugs = new Set<string>();
    let offset = 0;
    const step = 1000;
    while (true) {
      const { data: chunk, error } = await client
        .from('tool_videos')
        .select('tool_slug')
        .range(offset, offset + step - 1);
      if (error) throw error;
      if (!chunk || chunk.length === 0) break;
      for (const r of chunk) existingSlugs.add(r.tool_slug);
      if (chunk.length < step) break;
      offset += step;
    }

    // Priority 1: Tools never searched yet (recommended & new tools first)
    const queue: ToolCandidate[] = [];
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

    // Priority 2: If all tools have been searched, refresh oldest unpinned/unblocked (>60d)
    if (queue.length < limit) {
      const remaining = limit - queue.length;
      const cutoffIso = new Date(
        Date.now() - REFRESH_AGE_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: staleRows, error: staleErr } = await client
        .from('tool_videos')
        .select('tool_slug, tool_name')
        .eq('is_pinned', false)
        .neq('status', 'blocked')
        .lt('last_synced_at', cutoffIso)
        .order('last_synced_at', { ascending: true })
        .limit(remaining);

      if (staleErr) throw staleErr;

      if (staleRows && staleRows.length > 0) {
        const slugs = staleRows.map((r) => r.tool_slug);
        const { data: toolMeta } = await client
          .from('tools')
          .select('slug, tool_name, url, primary_category, is_recommended, is_new')
          .in('slug', slugs);

        const bySlug = new Map((toolMeta ?? []).map((t) => [t.slug, t as ToolCandidate]));
        for (const r of staleRows) {
          const t = bySlug.get(r.tool_slug);
          if (t) queue.push(t);
        }
      }
    }

    if (queue.length === 0) {
      return Response.json({
        message: 'All tools are up to date (nothing queued for YouTube sync)',
        processed: 0,
      });
    }

    // ── 2. Search YouTube & upsert results one by one (stops cleanly on quota) ─
    let matched = 0;
    let noMatch = 0;
    let errors = 0;
    let quotaStopped = false;
    const revalidatedPaths: string[] = [];

    for (const tool of queue) {
      const nowIso = new Date().toISOString();
      try {
        const videos = await searchTopToolVideos(tool, youtubeApiKey, 3);
        const best = videos[0];
        const extraVideos = videos.slice(1).map((v) => ({
          video_id: v.videoId,
          title: v.title,
          channel_title: v.channelTitle,
          published_at: v.publishedAt,
          duration_seconds: v.durationSeconds,
          view_count: v.viewCount,
          like_count: v.likeCount,
          thumbnail_url: v.thumbnailUrl,
          relevance_score: v.relevanceScore,
          is_official: v.isOfficial,
        }));

        if (best) {
          const { error: upsertErr } = await client
            .from('tool_videos')
            .upsert(
              {
                tool_slug: tool.slug,
                tool_name: tool.tool_name,
                video_id: best.videoId,
                title: best.title,
                channel_title: best.channelTitle,
                published_at: best.publishedAt,
                duration_seconds: best.durationSeconds,
                view_count: best.viewCount,
                like_count: best.likeCount,
                thumbnail_url: best.thumbnailUrl,
                relevance_score: best.relevanceScore,
                extra_videos: extraVideos,
                status: 'ok',
                last_error: null,
                last_synced_at: nowIso,
              },
              { onConflict: 'tool_slug' }
            );
          if (upsertErr) throw upsertErr;
          matched += 1;
          revalidatedPaths.push(`/tools/${tool.slug}`);
        } else {
          const { error: upsertErr } = await client
            .from('tool_videos')
            .upsert(
              {
                tool_slug: tool.slug,
                tool_name: tool.tool_name,
                video_id: null,
                title: null,
                channel_title: null,
                published_at: null,
                duration_seconds: null,
                view_count: null,
                like_count: null,
                thumbnail_url: null,
                relevance_score: 0,
                extra_videos: [],
                status: 'none',
                last_error: null,
                last_synced_at: nowIso,
              },
              { onConflict: 'tool_slug' }
            );
          if (upsertErr) throw upsertErr;
          noMatch += 1;
        }
      } catch (err) {
        if (err instanceof YouTubeQuotaError) {
          quotaStopped = true;
          console.warn('[cron/sync-youtube] Daily quota reached; stopping early.');
          break;
        }
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[cron/sync-youtube] Error for ${tool.slug}:`, msg);
        errors += 1;
        await client.from('tool_videos').upsert(
          {
            tool_slug: tool.slug,
            tool_name: tool.tool_name,
            status: 'error',
            last_error: msg.slice(0, 250),
            last_synced_at: nowIso,
          },
          { onConflict: 'tool_slug' }
        );
      }
    }

    // ── 3. Revalidate updated tool pages ─────────────────────────────────────
    for (const p of revalidatedPaths) {
      try {
        revalidatePath(p);
      } catch {
        // Ignore revalidation errors in non-ISR contexts
      }
    }

    console.log(
      `[cron/sync-youtube] Processed ${matched + noMatch + errors}/${queue.length} (matched=${matched}, noMatch=${noMatch}, errors=${errors}, quotaStopped=${quotaStopped})`
    );

    return Response.json({
      message: quotaStopped
        ? 'YouTube sync stopped early due to daily quota'
        : 'YouTube video sync completed',
      queued: queue.length,
      matched,
      noMatch,
      errors,
      quotaStopped,
      estimatedUnitsUsed: (matched + noMatch) * 101,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[cron/sync-youtube] Error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
