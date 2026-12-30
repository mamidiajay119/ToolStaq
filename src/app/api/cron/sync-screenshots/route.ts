import { type NextRequest } from 'next/server';
import { getServiceRoleClient } from '@/lib/supabase';
import {
  BrowserlessQuotaError,
  captureToolScreenshot,
  uploadToolScreenshot,
} from '@/lib/screenshots';

export const dynamic = 'force-dynamic';

// 15 tools per run × 2 daily runs = 30/day (~900/month, safely under 1,000 free Browserless units)
const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 20;
const REFRESH_AGE_DAYS = 90;
const MAX_FAILURES = 3;

interface ToolRow {
  slug: string;
  tool_name: string;
  url: string;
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

  const browserlessToken = process.env.BROWSERLESS_TOKEN;
  if (!browserlessToken) {
    return Response.json({ error: 'BROWSERLESS_TOKEN not configured' }, { status: 500 });
  }

  const limitParam = Number(request.nextUrl.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), MAX_LIMIT)
    : DEFAULT_LIMIT;

  try {
    const client = getServiceRoleClient();

    // ── 1. Load already-tracked screenshot slugs ─────────────────────────────
    const existingMap = new Map<string, { consecutive_failures: number }>();
    let offset = 0;
    const step = 1000;
    while (true) {
      const { data: chunk, error } = await client
        .from('tool_screenshots')
        .select('tool_slug, consecutive_failures')
        .range(offset, offset + step - 1);
      if (error) throw error;
      if (!chunk || chunk.length === 0) break;
      for (const r of chunk) {
        existingMap.set(r.tool_slug, { consecutive_failures: r.consecutive_failures ?? 0 });
      }
      if (chunk.length < step) break;
      offset += step;
    }

    // Priority 1: Tools never captured yet (recommended & new tools first)
    const queue: ToolRow[] = [];
    offset = 0;
    while (queue.length < limit) {
      const { data: toolsChunk, error } = await client
        .from('tools')
        .select('slug, tool_name, url, is_recommended, is_new')
        .order('is_recommended', { ascending: false, nullsFirst: false })
        .order('is_new', { ascending: false, nullsFirst: false })
        .order('tool_name', { ascending: true })
        .range(offset, offset + 500 - 1);

      if (error) throw error;
      if (!toolsChunk || toolsChunk.length === 0) break;

      for (const t of toolsChunk as ToolRow[]) {
        if (!t.url || existingMap.has(t.slug)) continue;
        queue.push(t);
        if (queue.length >= limit) break;
      }

      if (toolsChunk.length < 500) break;
      offset += 500;
    }

    // Priority 2: Refresh oldest captured screenshots older than 90 days
    if (queue.length < limit) {
      const remaining = limit - queue.length;
      const cutoffIso = new Date(
        Date.now() - REFRESH_AGE_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: staleRows, error: staleErr } = await client
        .from('tool_screenshots')
        .select('tool_slug, tool_name, source_url')
        .neq('status', 'blocked')
        .lt('consecutive_failures', MAX_FAILURES)
        .lt('captured_at', cutoffIso)
        .order('captured_at', { ascending: true })
        .limit(remaining);

      if (staleErr) throw staleErr;

      for (const r of staleRows ?? []) {
        queue.push({
          slug: r.tool_slug,
          tool_name: r.tool_name,
          url: r.source_url,
          is_recommended: null,
          is_new: null,
        });
      }
    }

    if (queue.length === 0) {
      return Response.json({
        message: 'All tool screenshots are up to date',
        captured: 0,
      });
    }

    // ── 2. Capture & upload screenshots sequentially (stops cleanly on quota) ─
    let captured = 0;
    let errors = 0;
    let quotaStopped = false;
    const capturedSlugs: string[] = [];

    for (const tool of queue) {
      const nowIso = new Date().toISOString();
      const prevFailures = existingMap.get(tool.slug)?.consecutive_failures ?? 0;

      try {
        const bytes = await captureToolScreenshot(tool.url, browserlessToken);
        const publicUrl = await uploadToolScreenshot(tool.slug, bytes);

        const { error: upsertErr } = await client.from('tool_screenshots').upsert(
          {
            tool_slug: tool.slug,
            tool_name: tool.tool_name,
            source_url: tool.url,
            image_url: publicUrl,
            file_size_bytes: bytes.byteLength,
            status: 'ok',
            consecutive_failures: 0,
            last_error: null,
            captured_at: nowIso,
          },
          { onConflict: 'tool_slug' }
        );
        if (upsertErr) throw upsertErr;

        captured += 1;
        capturedSlugs.push(tool.slug);
      } catch (err) {
        if (err instanceof BrowserlessQuotaError) {
          quotaStopped = true;
          console.warn('[cron/sync-screenshots] Browserless quota reached; stopping early.');
          break;
        }
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[cron/sync-screenshots] Failed for ${tool.slug}:`, msg);
        errors += 1;

        await client.from('tool_screenshots').upsert(
          {
            tool_slug: tool.slug,
            tool_name: tool.tool_name,
            source_url: tool.url,
            status: 'error',
            consecutive_failures: prevFailures + 1,
            last_error: msg.slice(0, 250),
            captured_at: nowIso,
          },
          { onConflict: 'tool_slug' }
        );
      }
    }

    console.log(
      `[cron/sync-screenshots] Captured ${captured}/${queue.length} (errors=${errors}, quotaStopped=${quotaStopped})`
    );

    return Response.json({
      message: quotaStopped
        ? 'Screenshot sync stopped early due to Browserless quota'
        : 'Screenshot sync completed',
      queued: queue.length,
      captured,
      errors,
      quotaStopped,
      capturedSlugs,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[cron/sync-screenshots] Error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
