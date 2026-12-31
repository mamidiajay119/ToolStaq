import { type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServiceRoleClient } from '@/lib/supabase';
import { refreshVideoMetadataBatch, searchTopToolVideos, YouTubeQuotaError } from '@/lib/youtube';
import type { ToolVideoItem } from '@/types/youtube';

export const dynamic = 'force-dynamic';

// Sized to stay safely under Cloudflare Workers Free 50-subrequest limit (~42 max).
// GitHub Action loops 4× per day (4 × 18 = 72 tools/day = ~7,272 units, under 10k YouTube quota).
const DEFAULT_LIMIT = 18;
const MAX_LIMIT = 20;
// Keep cached YouTube API metadata under YouTube's 30-day freshness requirement
const REFRESH_AGE_DAYS = 25;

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

  const singleSlug = request.nextUrl.searchParams.get('slug')?.trim() || null;
  const limitParam = Number(request.nextUrl.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), MAX_LIMIT)
    : DEFAULT_LIMIT;

  try {
    const client = getServiceRoleClient();
    const queue: ToolCandidate[] = [];
    let metadataRefreshed = 0;

    if (singleSlug) {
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
    // ── 0. Cheaply refresh existing cached video metadata older than 25 days ─
    // Uses videos.list (1 unit per 50 videos) to stay compliant with YouTube's 30-day rule.
    const refreshCutoffIso = new Date(
      Date.now() - REFRESH_AGE_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();
    const { data: agingVideos } = await client
      .from('tool_videos')
      .select('tool_slug, tool_name, video_id, extra_videos')
      .eq('status', 'ok')
      .not('video_id', 'is', null)
      .lt('last_synced_at', refreshCutoffIso)
      .order('last_synced_at', { ascending: true })
      .limit(20);

    if (agingVideos && agingVideos.length > 0) {
      const allIds = new Set<string>();
      for (const row of agingVideos) {
        if (row.video_id) allIds.add(row.video_id);
        const extras = Array.isArray(row.extra_videos) ? (row.extra_videos as ToolVideoItem[]) : [];
        for (const e of extras) {
          if (e?.video_id) allIds.add(e.video_id);
        }
      }

      const freshMap = await refreshVideoMetadataBatch(Array.from(allIds), youtubeApiKey);
      const nowIso = new Date().toISOString();
      const refreshUpsertRows: Record<string, unknown>[] = [];

      for (const row of agingVideos) {
        const freshPrimary = row.video_id ? freshMap.get(row.video_id) : undefined;
        const rawExtras = Array.isArray(row.extra_videos)
          ? (row.extra_videos as ToolVideoItem[])
          : [];
        const freshExtras: ToolVideoItem[] = rawExtras
          .map((e): ToolVideoItem | null => {
            const f = freshMap.get(e.video_id);
            if (!f) return null;
            return {
              ...e,
              title: f.title || e.title,
              channel_title: f.channelTitle || e.channel_title,
              published_at: f.publishedAt || e.published_at,
              duration_seconds: f.durationSeconds || e.duration_seconds,
              view_count: f.viewCount,
              like_count: f.likeCount,
              thumbnail_url: f.thumbnailUrl || e.thumbnail_url,
            };
          })
          .filter((e): e is ToolVideoItem => e !== null);

        if (freshPrimary) {
          refreshUpsertRows.push({
            tool_slug: row.tool_slug,
            tool_name: row.tool_name,
            video_id: row.video_id,
            title: freshPrimary.title,
            channel_title: freshPrimary.channelTitle,
            published_at: freshPrimary.publishedAt,
            duration_seconds: freshPrimary.durationSeconds,
            view_count: freshPrimary.viewCount,
            like_count: freshPrimary.likeCount,
            thumbnail_url: freshPrimary.thumbnailUrl,
            extra_videos: freshExtras,
            status: 'ok',
            last_synced_at: nowIso,
          });
          metadataRefreshed += 1;
        } else if (freshExtras.length > 0) {
          // Primary was deleted/unlisted; promote first surviving extra video
          const [promoted, ...rest] = freshExtras;
          refreshUpsertRows.push({
            tool_slug: row.tool_slug,
            tool_name: row.tool_name,
            video_id: promoted.video_id,
            title: promoted.title,
            channel_title: promoted.channel_title,
            published_at: promoted.published_at,
            duration_seconds: promoted.duration_seconds,
            view_count: promoted.view_count,
            like_count: promoted.like_count,
            thumbnail_url: promoted.thumbnail_url,
            extra_videos: rest,
            status: 'ok',
            last_synced_at: nowIso,
          });
          metadataRefreshed += 1;
        } else {
          // All cached videos became unavailable — clear metadata so it can be re-searched
          refreshUpsertRows.push({
            tool_slug: row.tool_slug,
            tool_name: row.tool_name,
            video_id: null,
            title: null,
            channel_title: null,
            published_at: null,
            duration_seconds: null,
            view_count: null,
            like_count: null,
            thumbnail_url: null,
            extra_videos: [],
            status: 'none',
            last_synced_at: nowIso,
          });
        }
      }

      if (refreshUpsertRows.length > 0) {
        const { error: refreshErr } = await client
          .from('tool_videos')
          .upsert(refreshUpsertRows, { onConflict: 'tool_slug' });
        if (refreshErr) {
          console.error('[cron/sync-youtube] Batched metadata refresh error:', refreshErr.message);
        }
      }
    }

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
    }

    if (queue.length === 0) {
      return Response.json({
        message: 'All tools are up to date (nothing queued for YouTube sync)',
        processed: 0,
      });
    }

    // ── 2. Search YouTube & batch-upsert once at the end (stops cleanly on quota) ─
    let matched = 0;
    let noMatch = 0;
    let errors = 0;
    let quotaStopped = false;
    const revalidatedPaths: string[] = [];
    const upsertRows: Record<string, unknown>[] = [];
    const errorRows: Record<string, unknown>[] = [];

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
          upsertRows.push({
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
          });
          matched += 1;
          revalidatedPaths.push(`/tools/${tool.slug}`);
        } else {
          upsertRows.push({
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
          });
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
        errorRows.push({
          tool_slug: tool.slug,
          tool_name: tool.tool_name,
          status: 'error',
          last_error: msg.slice(0, 250),
          last_synced_at: nowIso,
        });
      }
    }

    if (upsertRows.length > 0) {
      const { error: upsertErr } = await client
        .from('tool_videos')
        .upsert(upsertRows, { onConflict: 'tool_slug' });
      if (upsertErr) throw upsertErr;
    }

    if (errorRows.length > 0) {
      const { error: errUpsertErr } = await client
        .from('tool_videos')
        .upsert(errorRows, { onConflict: 'tool_slug' });
      if (errUpsertErr) throw errUpsertErr;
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
      metadataRefreshed,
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
