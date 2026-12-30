import { type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';
import { getServiceRoleClient } from '@/lib/supabase';
import {
  extractMatchableDomain,
  fetchProductHuntAILaunches,
  normalizeToolNameKey,
  resolveProductHuntWebsite,
} from '@/lib/producthunt';
import type { PHReviewStatus } from '@/types/producthunt';

export const dynamic = 'force-dynamic';

const DEFAULT_HOURS = 48;
const MAX_HOURS = 168; // 7 days
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 30;
const DEFAULT_MIN_VOTES = 30;
const DIGEST_MIN_VOTES = 50;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

interface ExistingLaunchRow {
  ph_id: string;
  review_status: PHReviewStatus;
  notified_at: string | null;
  canonical_url: string | null;
  canonical_domain: string | null;
}

interface NewDiscoveryItem {
  ph_id: string;
  name: string;
  tagline: string | null;
  votes_count: number;
  comments_count: number;
  ph_url: string;
  canonical_url: string | null;
  canonical_domain: string | null;
  topics: string[];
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

  const phToken = process.env.PRODUCT_HUNT_TOKEN;
  if (!phToken) {
    return Response.json(
      { error: 'PRODUCT_HUNT_TOKEN not configured' },
      { status: 500 }
    );
  }

  const hoursParam = Number(request.nextUrl.searchParams.get('hours') || DEFAULT_HOURS);
  const hours = Number.isFinite(hoursParam)
    ? Math.min(Math.max(1, Math.floor(hoursParam)), MAX_HOURS)
    : DEFAULT_HOURS;

  const limitParam = Number(request.nextUrl.searchParams.get('limit') || DEFAULT_LIMIT);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, Math.floor(limitParam)), MAX_LIMIT)
    : DEFAULT_LIMIT;

  const minVotesParam = Number(
    request.nextUrl.searchParams.get('minVotes') ?? DEFAULT_MIN_VOTES
  );
  const minVotes = Number.isFinite(minVotesParam)
    ? Math.min(Math.max(0, Math.floor(minVotesParam)), 5000)
    : DEFAULT_MIN_VOTES;

  const shouldNotify = request.nextUrl.searchParams.get('notify') !== 'false';

  try {
    const client = getServiceRoleClient();
    const postedAfterISO = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

    // ── 1. Fetch latest AI launches from Product Hunt GraphQL v2 ───────────
    const rawPosts = await fetchProductHuntAILaunches({
      token: phToken,
      postedAfterISO,
      first: limit,
    });

    const qualifyingPosts = rawPosts.filter((p) => p.votesCount >= minVotes);
    if (qualifyingPosts.length === 0) {
      return Response.json({
        message: 'No qualifying Product Hunt AI launches found in window',
        fetched: rawPosts.length,
        qualified: 0,
        hours,
        minVotes,
      });
    }

    // ── 2. Build domain + name lookup tables from existing ToolStaq tools ──
    const domainToSlug = new Map<string, string>();
    const nameKeyToSlug = new Map<string, string>();
    let offset = 0;
    const step = 1000;
    while (true) {
      const { data: toolsChunk, error } = await client
        .from('tools')
        .select('slug, tool_name, url')
        .range(offset, offset + step - 1);
      if (error) throw error;
      if (!toolsChunk || toolsChunk.length === 0) break;

      for (const t of toolsChunk) {
        const domain = extractMatchableDomain(t.url);
        if (domain && !domainToSlug.has(domain)) {
          domainToSlug.set(domain, t.slug);
        }
        const nameKey = normalizeToolNameKey(t.tool_name || '');
        if (nameKey.length >= 3 && !nameKeyToSlug.has(nameKey)) {
          nameKeyToSlug.set(nameKey, t.slug);
        }
      }

      if (toolsChunk.length < step) break;
      offset += step;
    }

    // ── 3. Load any existing ph_launches rows to preserve review status ────
    const phIds = qualifyingPosts.map((p) => p.id);
    const { data: existingRows, error: existingErr } = await client
      .from('ph_launches')
      .select('ph_id, review_status, notified_at, canonical_url, canonical_domain')
      .in('ph_id', phIds);

    if (existingErr) throw existingErr;

    const existingById = new Map<string, ExistingLaunchRow>(
      ((existingRows ?? []) as ExistingLaunchRow[]).map((r) => [r.ph_id, r])
    );

    // ── 4. Resolve redirects, match against ToolStaq, and upsert ───────────
    const nowIso = new Date().toISOString();
    let matchedCount = 0;
    let newDiscoveriesCount = 0;
    let updatedCount = 0;
    const revalidatedPaths = new Set<string>();
    const digestCandidates: NewDiscoveryItem[] = [];

    for (const post of qualifyingPosts) {
      const existing = existingById.get(post.id);

      // Avoid re-resolving redirect URL if already resolved on an earlier run
      let canonicalUrl = existing?.canonical_url ?? null;
      let canonicalDomain = existing?.canonical_domain ?? null;
      if (!canonicalDomain && post.website) {
        const resolved = await resolveProductHuntWebsite(post.website);
        canonicalUrl = resolved.canonicalUrl;
        canonicalDomain = resolved.canonicalDomain;
      }

      // Match against ToolStaq tools (domain first, exact normalized name second)
      let matchedToolSlug: string | null = null;
      if (canonicalDomain && domainToSlug.has(canonicalDomain)) {
        matchedToolSlug = domainToSlug.get(canonicalDomain) ?? null;
      } else {
        const nameKey = normalizeToolNameKey(post.name);
        if (nameKey.length >= 4 && nameKeyToSlug.has(nameKey)) {
          matchedToolSlug = nameKeyToSlug.get(nameKey) ?? null;
        }
      }

      // Preserve manual editorial decisions (queued / added / dismissed)
      let reviewStatus: PHReviewStatus;
      if (
        existing &&
        (existing.review_status === 'queued' ||
          existing.review_status === 'added' ||
          existing.review_status === 'dismissed')
      ) {
        reviewStatus = existing.review_status;
      } else if (matchedToolSlug) {
        reviewStatus = 'matched';
      } else {
        reviewStatus = 'new';
      }

      const { error: upsertErr } = await client
        .from('ph_launches')
        .upsert(
          {
            ph_id: post.id,
            slug: post.slug,
            name: post.name,
            tagline: post.tagline,
            votes_count: post.votesCount,
            comments_count: post.commentsCount,
            reviews_rating: post.reviewsRating,
            ph_url: post.url,
            website_url: post.website,
            canonical_url: canonicalUrl,
            canonical_domain: canonicalDomain,
            thumbnail_url: post.thumbnailUrl,
            topics: post.topics,
            launched_at: post.createdAt,
            matched_tool_slug: matchedToolSlug,
            review_status: reviewStatus,
            last_synced_at: nowIso,
          },
          { onConflict: 'ph_id' }
        );

      if (upsertErr) throw upsertErr;

      if (matchedToolSlug) {
        matchedCount += 1;
        revalidatedPaths.add(`/tools/${matchedToolSlug}`);
      } else if (!existing) {
        newDiscoveriesCount += 1;
      } else {
        updatedCount += 1;
      }

      // Queue for discovery digest if unmatched, unreviewed, >= 50 votes, and not yet emailed
      if (
        !matchedToolSlug &&
        reviewStatus === 'new' &&
        post.votesCount >= DIGEST_MIN_VOTES &&
        !existing?.notified_at
      ) {
        digestCandidates.push({
          ph_id: post.id,
          name: post.name,
          tagline: post.tagline,
          votes_count: post.votesCount,
          comments_count: post.commentsCount,
          ph_url: post.url,
          canonical_url: canonicalUrl,
          canonical_domain: canonicalDomain,
          topics: post.topics,
        });
      }
    }

    // ── 5. Optional discovery digest email via Resend ──────────────────────
    let digestSent = false;
    const resendApiKey = process.env.RESEND_API_KEY;
    if (shouldNotify && resendApiKey && digestCandidates.length > 0) {
      try {
        const resend = new Resend(resendApiKey);
        const fromAddress =
          process.env.RESEND_FROM_EMAIL || 'ToolStaq Discovery <newsletter@toolstaq.com>';

        const sortedDigest = [...digestCandidates].sort(
          (a, b) => b.votes_count - a.votes_count
        );

        const textLines = [
          `Product Hunt AI Discovery Queue (${sortedDigest.length} new launches)`,
          '',
          ...sortedDigest.map(
            (item, idx) =>
              `${idx + 1}. ${item.name} (${item.votes_count} upvotes, ${item.comments_count} comments)\n` +
              `   ${item.tagline || 'No tagline'}\n` +
              `   Website: ${item.canonical_url || 'N/A'}\n` +
              `   Product Hunt: ${item.ph_url}\n`
          ),
        ];

        const htmlRows = sortedDigest
          .map(
            (item) => `
            <div style="padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 12px;">
              <div style="font-size: 16px; font-weight: 600; color: #0f172a;">
                ${escapeHtml(item.name)}
                <span style="font-size: 13px; font-weight: 500; color: #da552f; margin-left: 8px;">▲ ${item.votes_count}</span>
              </div>
              ${item.tagline ? `<p style="margin: 6px 0 8px; color: #475569; font-size: 14px;">${escapeHtml(item.tagline)}</p>` : ''}
              <div style="font-size: 13px;">
                ${item.canonical_url ? `<a href="${escapeHtml(item.canonical_url)}" style="color: #2563eb; margin-right: 12px;">Visit Website ↗</a>` : ''}
                <a href="${escapeHtml(item.ph_url)}" style="color: #da552f;">View on Product Hunt ↗</a>
              </div>
            </div>`
          )
          .join('');

        const { error: emailErr } = await resend.emails.send({
          from: fromAddress,
          to: 'contactus@toolstaq.com',
          subject: `[PH Discovery] ${sortedDigest.length} new AI tool${sortedDigest.length === 1 ? '' : 's'} trending on Product Hunt`,
          text: textLines.join('\n'),
          html: `
            <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 640px; padding: 20px; color: #1e293b;">
              <h2 style="margin: 0 0 6px;">New AI Launches on Product Hunt</h2>
              <p style="margin: 0 0 18px; color: #64748b; font-size: 14px;">
                Unmatched AI tools with ${DIGEST_MIN_VOTES}+ upvotes queued in <code>public.ph_launches</code>.
              </p>
              ${htmlRows}
            </div>
          `,
        });

        if (!emailErr) {
          digestSent = true;
          await client
            .from('ph_launches')
            .update({ notified_at: nowIso })
            .in(
              'ph_id',
              sortedDigest.map((d) => d.ph_id)
            );
        } else {
          console.error('[cron/sync-producthunt] Resend digest error:', emailErr);
        }
      } catch (emailEx) {
        console.error('[cron/sync-producthunt] Digest send exception:', emailEx);
      }
    }

    // ── 6. Revalidate matched tool pages ───────────────────────────────────
    for (const p of revalidatedPaths) {
      try {
        revalidatePath(p);
      } catch {
        // Ignore revalidation errors in non-ISR contexts
      }
    }

    console.log(
      `[cron/sync-producthunt] Fetched=${rawPosts.length}, qualified=${qualifyingPosts.length}, matched=${matchedCount}, new=${newDiscoveriesCount}, updated=${updatedCount}, digestSent=${digestSent}`
    );

    return Response.json({
      message: 'Product Hunt AI launches sync completed',
      fetched: rawPosts.length,
      qualified: qualifyingPosts.length,
      matched: matchedCount,
      newDiscoveries: newDiscoveriesCount,
      updated: updatedCount,
      digestCandidates: digestCandidates.length,
      digestSent,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[cron/sync-producthunt] Error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
