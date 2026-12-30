import { supabase } from './supabase';
import type { ToolVideo } from '@/types/youtube';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
const MIN_DURATION_SECONDS = 90; // Exclude YouTube Shorts / tiny teasers
const MAX_DURATION_SECONDS = 45 * 60; // Exclude multi-hour livestreams
const MIN_RELEVANCE_SCORE = 45;

export class YouTubeQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YouTubeQuotaError';
  }
}

export interface YouTubeVideoCandidate {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
  thumbnailUrl: string;
  relevanceScore: number;
}

// ── Formatters ────────────────────────────────────────────────

export function parseIso8601Duration(iso: string | undefined): number {
  if (!iso) return 0;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  return hours * 3600 + mins * 60 + secs;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function toIso8601Duration(seconds: number | null | undefined): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `PT${h > 0 ? `${h}H` : ''}${m > 0 ? `${m}M` : ''}${s > 0 || (!h && !m) ? `${s}S` : ''}`;
}

export function formatViewCount(views: number | null | undefined): string {
  if (views === null || views === undefined) return '';
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, '')}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1).replace(/\.0$/, '')}k views`;
  return `${views} views`;
}

// ── Relevance Scoring ─────────────────────────────────────────

const INTENT_KEYWORDS = [
  'tutorial',
  'walkthrough',
  'review',
  'demo',
  'guide',
  'how to',
  'benchmark',
  'explained',
  'full course',
  'getting started',
];

function scoreCandidate(params: {
  toolName: string;
  primaryCategory: string;
  title: string;
  description: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
}): number {
  const nameLower = params.toolName.toLowerCase().trim();
  const titleLower = params.title.toLowerCase();
  const descHead = params.description.slice(0, 300).toLowerCase();

  // Hard filters: Shorts or livestreams
  if (params.durationSeconds < MIN_DURATION_SECONDS || params.durationSeconds > MAX_DURATION_SECONDS) {
    return -1;
  }
  if (titleLower.includes('#shorts') || titleLower.includes('#short')) {
    return -1;
  }

  let score = 0;

  // 1. Tool name presence (required in either title or top of description)
  const inTitle = titleLower.includes(nameLower);
  const inDesc = descHead.includes(nameLower);
  if (!inTitle && !inDesc) {
    return -1;
  }
  if (inTitle) score += 40;
  else if (inDesc) score += 15;

  // 2. Tutorial / review / walkthrough intent in title
  if (INTENT_KEYWORDS.some((kw) => titleLower.includes(kw))) {
    score += 15;
  }

  // 3. AI / category relevance signal (guards against generic names like "Jan", "Warp", "Flux")
  const catWord = params.primaryCategory.replace(/^AI\s+/i, '').toLowerCase().split(/\s+/)[0] || '';
  if (
    titleLower.includes('ai') ||
    descHead.includes('ai') ||
    (catWord.length >= 4 && (titleLower.includes(catWord) || descHead.includes(catWord)))
  ) {
    score += 10;
  }

  // 4. Recency (AI tools evolve rapidly)
  const publishedMs = new Date(params.publishedAt).getTime();
  if (!Number.isNaN(publishedMs)) {
    const ageMonths = (Date.now() - publishedMs) / (1000 * 60 * 60 * 24 * 30);
    if (ageMonths <= 6) score += 20;
    else if (ageMonths <= 18) score += 12;
    else if (ageMonths <= 30) score += 5;
  }

  // 5. Community validation (views & like ratio)
  if (params.viewCount >= 10_000) score += 15;
  else if (params.viewCount >= 1_000) score += 8;
  else if (params.viewCount < 200) score -= 10;

  if (params.viewCount >= 500 && params.likeCount / params.viewCount >= 0.02) {
    score += 5;
  }

  return score;
}

// ── YouTube Data API v3 Client ────────────────────────────────

interface YTSearchResponse {
  items?: Array<{ id?: { videoId?: string } }>;
  error?: { code?: number; message?: string; errors?: Array<{ reason?: string }> };
}

interface YTVideosResponse {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      description?: string;
      channelTitle?: string;
      publishedAt?: string;
      thumbnails?: {
        maxres?: { url?: string };
        high?: { url?: string };
        medium?: { url?: string };
      };
    };
    contentDetails?: { duration?: string };
    statistics?: { viewCount?: string; likeCount?: string };
    status?: { embeddable?: boolean; privacyStatus?: string };
  }>;
  error?: { code?: number; message?: string; errors?: Array<{ reason?: string }> };
}

/**
 * Searches YouTube for the best tutorial/walkthrough/review video for a given tool.
 * Costs 101 YouTube API units (100 for search.list + 1 for videos.list).
 * Returns null if no candidate passes strict quality & relevance thresholds.
 */
export async function searchBestToolVideo(
  tool: { tool_name: string; primary_category: string },
  apiKey: string
): Promise<YouTubeVideoCandidate | null> {
  const query = `"${tool.tool_name}" AI (tutorial OR walkthrough OR review OR demo)`;

  const searchUrl = new URL(`${YT_API_BASE}/search`);
  searchUrl.searchParams.set('part', 'id');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('maxResults', '5');
  searchUrl.searchParams.set('order', 'relevance');
  searchUrl.searchParams.set('videoEmbeddable', 'true');
  searchUrl.searchParams.set('videoSyndicated', 'true');
  searchUrl.searchParams.set('relevanceLanguage', 'en');
  searchUrl.searchParams.set('safeSearch', 'strict');
  searchUrl.searchParams.set('key', apiKey);

  const searchRes = await fetch(searchUrl.toString());
  const searchJson = (await searchRes.json()) as YTSearchResponse;

  if (!searchRes.ok) {
    const reason = searchJson.error?.errors?.[0]?.reason || '';
    const msg = searchJson.error?.message || `HTTP ${searchRes.status}`;
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
      throw new YouTubeQuotaError(msg);
    }
    throw new Error(`YouTube search.list error: ${msg}`);
  }

  const videoIds = (searchJson.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) return null;

  // Enrich all 5 candidates in 1 API unit
  const videosUrl = new URL(`${YT_API_BASE}/videos`);
  videosUrl.searchParams.set('part', 'snippet,contentDetails,statistics,status');
  videosUrl.searchParams.set('id', videoIds.join(','));
  videosUrl.searchParams.set('key', apiKey);

  const videosRes = await fetch(videosUrl.toString());
  const videosJson = (await videosRes.json()) as YTVideosResponse;

  if (!videosRes.ok) {
    const reason = videosJson.error?.errors?.[0]?.reason || '';
    const msg = videosJson.error?.message || `HTTP ${videosRes.status}`;
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
      throw new YouTubeQuotaError(msg);
    }
    throw new Error(`YouTube videos.list error: ${msg}`);
  }

  let best: YouTubeVideoCandidate | null = null;

  for (const item of videosJson.items ?? []) {
    if (item.status?.embeddable === false || item.status?.privacyStatus !== 'public') {
      continue;
    }

    const title = item.snippet?.title?.trim() || '';
    const description = item.snippet?.description || '';
    const channelTitle = item.snippet?.channelTitle?.trim() || '';
    const publishedAt = item.snippet?.publishedAt || '';
    const durationSeconds = parseIso8601Duration(item.contentDetails?.duration);
    const viewCount = Number(item.statistics?.viewCount || 0);
    const likeCount = Number(item.statistics?.likeCount || 0);

    if (!title || !publishedAt) continue;

    const score = scoreCandidate({
      toolName: tool.tool_name,
      primaryCategory: tool.primary_category || '',
      title,
      description,
      publishedAt,
      durationSeconds,
      viewCount,
      likeCount,
    });

    if (score < MIN_RELEVANCE_SCORE) continue;

    const thumbnailUrl =
      item.snippet?.thumbnails?.high?.url ||
      item.snippet?.thumbnails?.medium?.url ||
      `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;

    if (!best || score > best.relevanceScore) {
      best = {
        videoId: item.id,
        title,
        channelTitle,
        publishedAt,
        durationSeconds,
        viewCount,
        likeCount,
        thumbnailUrl,
        relevanceScore: score,
      };
    }
  }

  return best;
}

// ── Supabase Read Helper (Safe before migration is applied) ───

export async function getToolVideoBySlug(toolSlug: string): Promise<ToolVideo | null> {
  const { data, error } = await supabase
    .from('tool_videos')
    .select('*')
    .eq('tool_slug', toolSlug)
    .eq('status', 'ok')
    .not('video_id', 'is', null)
    .maybeSingle();

  if (error) {
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error(`[youtube] Error fetching video for ${toolSlug}:`, error.message);
    }
    return null;
  }

  return (data as ToolVideo) ?? null;
}
