import { supabase } from './supabase';
import type { ToolVideo, ToolVideoItem } from '@/types/youtube';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
const MIN_DURATION_SECONDS = 90; // Exclude YouTube Shorts / tiny teasers
const MAX_DURATION_SECONDS = 60 * 60; // Exclude multi-hour livestreams
const MIN_RELEVANCE_SCORE = 55;
const MAX_VIDEOS_PER_TOOL = 3;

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
  isOfficial: boolean;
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

// ── Relevance, Official Channel & Popularity Scoring ──────────

function normalizeAlphaNum(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getDomainBrand(urlStr?: string): string {
  if (!urlStr) return '';
  try {
    const host = new URL(urlStr.startsWith('http') ? urlStr : `https://${urlStr}`).hostname
      .replace(/^www\./, '')
      .toLowerCase();
    const parts = host.split('.');
    const root = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    return normalizeAlphaNum(root || '');
  } catch {
    return '';
  }
}

function isOfficialChannel(channelTitle: string, toolName: string, toolUrl?: string): boolean {
  const ch = normalizeAlphaNum(channelTitle);
  const name = normalizeAlphaNum(toolName);
  const brand = getDomainBrand(toolUrl);

  if (!ch || ch.length < 3) return false;
  if (name.length >= 4 && (ch === name || ch === `${name}ai` || ch === `${name}official`)) {
    return true;
  }
  if (brand.length >= 4 && (ch === brand || ch === `${brand}ai` || ch === `${brand}official`)) {
    return true;
  }
  // e.g. "Adobe" channel for "Adobe Firefly" / "Adobe Premiere Pro"
  const firstWord = normalizeAlphaNum(toolName.split(/\s+/)[0] || '');
  if (firstWord.length >= 4 && ch === firstWord && brand === firstWord) {
    return true;
  }
  return false;
}

const CORE_TUTORIAL_PHRASES = [
  'tutorial',
  'for beginners',
  'how to use',
  'walkthrough',
  'full course',
  'complete guide',
  'getting started',
  'beginner',
  'crash course',
  'explained',
  'overview',
  'review',
  'demo',
];

const SPAM_OR_NICHE_CLICKBAIT = [
  '#shorts',
  '#short',
  'make money',
  '$1000',
  '$10,000',
  'faceless',
  'ai anime',
  'viral video',
  'passive income',
  'side hustle',
  'get rich',
];

function scoreCandidate(params: {
  toolName: string;
  toolUrl?: string;
  primaryCategory: string;
  title: string;
  description: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
}): { score: number; isOfficial: boolean } {
  const nameLower = params.toolName.toLowerCase().trim();
  const titleLower = params.title.toLowerCase();
  const descHead = params.description.slice(0, 350).toLowerCase();

  // Hard filters: Shorts, livestreams, or obvious clickbait spam
  if (
    params.durationSeconds < MIN_DURATION_SECONDS ||
    params.durationSeconds > MAX_DURATION_SECONDS
  ) {
    return { score: -1, isOfficial: false };
  }
  if (SPAM_OR_NICHE_CLICKBAIT.some((bad) => titleLower.includes(bad))) {
    return { score: -1, isOfficial: false };
  }

  const official = isOfficialChannel(params.channelTitle, params.toolName, params.toolUrl);

  // Tool name MUST appear in title (or description if it's the official channel)
  const inTitle = titleLower.includes(nameLower);
  const inDesc = descHead.includes(nameLower);
  if (!inTitle && !(official && inDesc)) {
    return { score: -1, isOfficial: official };
  }

  let score = 0;

  // 1. Official channel priority boost
  if (official) score += 35;

  // 2. Title focus: exact tool name in title + starts with or focuses directly on the tool
  if (inTitle) score += 30;
  if (
    titleLower.startsWith(nameLower) ||
    titleLower.includes(`how to use ${nameLower}`) ||
    titleLower.includes(`${nameLower} tutorial`) ||
    titleLower.includes(`${nameLower} for beginners`) ||
    titleLower.includes(`${nameLower} walkthrough`) ||
    titleLower.includes(`${nameLower} review`)
  ) {
    score += 20;
  }

  // Penalize multi-tool combo videos where this tool is only a side ingredient (e.g. "with X & Y")
  if (
    !official &&
    (titleLower.includes(`with ${nameLower} &`) ||
      titleLower.includes(`with ${nameLower} +`) ||
      titleLower.includes(`using ${nameLower} and `))
  ) {
    score -= 25;
  }

  // 3. Core tutorial / walkthrough / review intent in title
  if (CORE_TUTORIAL_PHRASES.some((kw) => titleLower.includes(kw))) {
    score += 15;
  }

  // 4. Strong popularity weighting (popular tutorials win over tiny niche uploads)
  if (params.viewCount >= 1_000_000) score += 35;
  else if (params.viewCount >= 250_000) score += 28;
  else if (params.viewCount >= 50_000) score += 22;
  else if (params.viewCount >= 10_000) score += 15;
  else if (params.viewCount >= 2_000) score += 8;
  else if (params.viewCount < 500 && !official) score -= 15;

  // Like-to-view quality signal
  if (params.viewCount >= 1_000 && params.likeCount / params.viewCount >= 0.02) {
    score += 5;
  }

  // 5. Balanced recency (prefer current UIs without overriding popularity)
  const publishedMs = new Date(params.publishedAt).getTime();
  if (!Number.isNaN(publishedMs)) {
    const ageMonths = (Date.now() - publishedMs) / (1000 * 60 * 60 * 24 * 30);
    if (ageMonths <= 12) score += 12;
    else if (ageMonths <= 24) score += 8;
    else if (ageMonths <= 36) score += 3;
    else if (ageMonths > 48) score -= 10;
  }

  return { score, isOfficial: official };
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
 * Searches YouTube for up to 3 top tutorial/walkthrough/official videos for a tool.
 * Costs 101 YouTube API units total (100 for search.list maxResults=10 + 1 for videos.list).
 */
export async function searchTopToolVideos(
  tool: { tool_name: string; url?: string; primary_category: string },
  apiKey: string,
  maxVideos = MAX_VIDEOS_PER_TOOL
): Promise<YouTubeVideoCandidate[]> {
  const needsAiDisambiguator = tool.tool_name.trim().length <= 6;
  const query = needsAiDisambiguator
    ? `"${tool.tool_name}" AI tutorial OR walkthrough OR "how to use"`
    : `"${tool.tool_name}" tutorial OR walkthrough OR "how to use" OR review`;

  const searchUrl = new URL(`${YT_API_BASE}/search`);
  searchUrl.searchParams.set('part', 'id');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('maxResults', '10');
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

  if (videoIds.length === 0) return [];

  // Enrich all 10 candidates in 1 API unit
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

  const scored: YouTubeVideoCandidate[] = [];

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

    const { score, isOfficial } = scoreCandidate({
      toolName: tool.tool_name,
      toolUrl: tool.url,
      primaryCategory: tool.primary_category || '',
      title,
      description,
      channelTitle,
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

    scored.push({
      videoId: item.id,
      title,
      channelTitle,
      publishedAt,
      durationSeconds,
      viewCount,
      likeCount,
      thumbnailUrl,
      relevanceScore: score,
      isOfficial,
    });
  }

  // Sort by highest score, then highest view count
  scored.sort((a, b) => b.relevanceScore - a.relevanceScore || b.viewCount - a.viewCount);

  // Pick up to 3 videos with channel diversity (allow multiple from official channel)
  const selected: YouTubeVideoCandidate[] = [];
  const seenChannels = new Set<string>();

  for (const cand of scored) {
    const chKey = cand.channelTitle.toLowerCase();
    if (!cand.isOfficial && seenChannels.has(chKey)) continue;
    selected.push(cand);
    seenChannels.add(chKey);
    if (selected.length >= maxVideos) break;
  }

  return selected;
}

/**
 * Cheaply refreshes metadata (title, channel, views, likes, duration, embeddable)
 * for up to 50 video IDs per API unit via videos.list.
 * Keeps cached YouTube metadata compliant with YouTube's 30-day refresh requirement.
 */
export async function refreshVideoMetadataBatch(
  videoIds: string[],
  apiKey: string
): Promise<Map<string, {
  title: string;
  channelTitle: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
  thumbnailUrl: string;
}>> {
  const result = new Map<
    string,
    {
      title: string;
      channelTitle: string;
      publishedAt: string;
      durationSeconds: number;
      viewCount: number;
      likeCount: number;
      thumbnailUrl: string;
    }
  >();

  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const videosUrl = new URL(`${YT_API_BASE}/videos`);
    videosUrl.searchParams.set('part', 'snippet,contentDetails,statistics,status');
    videosUrl.searchParams.set('id', chunk.join(','));
    videosUrl.searchParams.set('key', apiKey);

    const res = await fetch(videosUrl.toString());
    const json = (await res.json()) as YTVideosResponse;

    if (!res.ok) {
      const reason = json.error?.errors?.[0]?.reason || '';
      const msg = json.error?.message || `HTTP ${res.status}`;
      if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
        throw new YouTubeQuotaError(msg);
      }
      throw new Error(`YouTube videos.list refresh error: ${msg}`);
    }

    for (const item of json.items ?? []) {
      if (item.status?.embeddable === false || item.status?.privacyStatus !== 'public') {
        continue;
      }
      result.set(item.id, {
        title: item.snippet?.title?.trim() || '',
        channelTitle: item.snippet?.channelTitle?.trim() || '',
        publishedAt: item.snippet?.publishedAt || '',
        durationSeconds: parseIso8601Duration(item.contentDetails?.duration),
        viewCount: Number(item.statistics?.viewCount || 0),
        likeCount: Number(item.statistics?.likeCount || 0),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
      });
    }
  }

  return result;
}

/** Normalizes primary + extra_videos into a unified array of up to 3 ToolVideoItem entries */
export function getAllToolVideoItems(video: ToolVideo | null): ToolVideoItem[] {
  if (!video || !video.video_id) return [];
  const primary: ToolVideoItem = {
    video_id: video.video_id,
    title: video.title || `${video.tool_name} Tutorial`,
    channel_title: video.channel_title || '',
    published_at: video.published_at,
    duration_seconds: video.duration_seconds,
    view_count: video.view_count,
    like_count: video.like_count,
    thumbnail_url: video.thumbnail_url,
    relevance_score: video.relevance_score,
  };
  const extras = Array.isArray(video.extra_videos)
    ? video.extra_videos.filter((v) => v && v.video_id && v.video_id !== video.video_id)
    : [];
  return [primary, ...extras].slice(0, MAX_VIDEOS_PER_TOOL);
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
