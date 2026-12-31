import { supabase } from './supabase';
import type { ToolVideo, ToolVideoItem } from '@/types/youtube';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
const MIN_DURATION_SECONDS = 90; // Exclude YouTube Shorts / tiny teasers
const MAX_DURATION_SECONDS = 60 * 60; // Exclude multi-hour livestreams
const MAX_VIDEO_AGE_MONTHS = 18; // Cap to last 1.5 years so only up-to-date AI tutorials appear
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

// Non-software / entertainment phrases that indicate a movie, game, TV show, or music video
const NON_SOFTWARE_BLOCKLIST = [
  'movie review',
  'film review',
  'official trailer',
  'teaser trailer',
  'movie clip',
  'ending explained',
  'box office',
  'full movie',
  'soundtrack',
  'music video',
  'official audio',
  'lyrics',
  'gameplay',
  'playthrough',
  "let's play",
  'speedrun',
  'boss fight',
  'superpowers',
  'spoiler',
  'blu-ray',
  'netflix',
  'disney+',
  'hbo max',
  'prime video',
  'anime',
  'movie ',
  ' film ',
];

// YouTube categoryIds that represent entertainment, movies, gaming, music, sports, etc.
// Software/AI tutorials belong in 28 (Science & Tech), 27 (Education), 26 (Howto), 22 (People & Blogs), 25 (News).
const BLOCKED_YT_CATEGORY_IDS = new Set([
  '1',  // Film & Animation
  '2',  // Autos & Vehicles
  '10', // Music
  '15', // Pets & Animals
  '17', // Sports
  '18', // Short Movies
  '19', // Travel & Events
  '20', // Gaming
  '21', // Videoblogging
  '23', // Comedy
  '24', // Entertainment
  '30', // Movies
  '31', // Anime/Animation
  '32', // Action/Adventure
  '33', // Classics
  '34', // Comedy
  '35', // Documentary
  '36', // Drama
  '37', // Family
  '38', // Foreign
  '39', // Horror
  '40', // Sci-Fi/Fantasy
  '41', // Thriller
  '42', // Shorts
  '43', // Shows
  '44', // Trailers
]);

const SOFTWARE_OR_AI_CONTEXT_REGEX =
  /\b(ai|a\.i\.|artificial intelligence|llm|llms|gpt|chatgpt|claude|gemini|software|app|apps|webapp|platform|saas|tool|tools|workflow|workflows|dashboard|prompt|prompts|automation|workspace|plugin|extension|api|sdk|no-code|nocode|low-code|code editor|ide|generator|assistant|agent|agents|tutorial|walkthrough|how to use|features|pricing|demo|ui|ux|figma|notion|deck|decks|slides|presentation)\b/i;

function extractDomainHost(urlStr?: string): string {
  if (!urlStr) return '';
  try {
    return new URL(urlStr.startsWith('http') ? urlStr : `https://${urlStr}`).hostname
      .replace(/^www\./i, '')
      .toLowerCase();
  } catch {
    return '';
  }
}

function extractCategoryKeywords(category: string): string[] {
  const stop = new Set(['ai', 'and', 'for', 'the', 'tool', 'tools', 'app', 'apps', 'platform']);
  return category
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !stop.has(w));
}

function scoreCandidate(params: {
  toolName: string;
  toolUrl?: string;
  primaryCategory: string;
  title: string;
  description: string;
  channelTitle: string;
  categoryId?: string;
  tags?: string[];
  defaultLanguage?: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
}): { score: number; isOfficial: boolean } {
  const nameLower = params.toolName.toLowerCase().trim();
  const titleLower = params.title.toLowerCase();
  const descHead = params.description.slice(0, 600).toLowerCase();
  const tagsText = (params.tags ?? []).join(' ').toLowerCase();
  const combinedText = `${titleLower} ${descHead} ${tagsText}`;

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

  // Reject entertainment/movie/gaming/music YouTube categories (unless official tool channel)
  if (!official && params.categoryId && BLOCKED_YT_CATEGORY_IDS.has(params.categoryId)) {
    return { score: -1, isOfficial: false };
  }

  // Reject movie/game/TV/music review titles or descriptions (unless official channel)
  if (!official && NON_SOFTWARE_BLOCKLIST.some((bad) => titleLower.includes(bad) || descHead.includes(bad))) {
    return { score: -1, isOfficial: false };
  }

  // Reject videos older than 1.5 years (18 months) so only up-to-date tutorials appear
  const publishedMs = new Date(params.publishedAt).getTime();
  if (!Number.isNaN(publishedMs)) {
    const ageMonths = (Date.now() - publishedMs) / (1000 * 60 * 60 * 24 * 30);
    if (ageMonths > MAX_VIDEO_AGE_MONTHS) {
      return { score: -1, isOfficial: false };
    }
  }

  // Tool name MUST appear in title (or description if it's the official channel)
  const inTitle = titleLower.includes(nameLower);
  const inDesc = descHead.includes(nameLower);
  if (!inTitle && !(official && inDesc)) {
    return { score: -1, isOfficial: official };
  }

  // Positive tool-relevance verification: must either be official, link to the tool's domain,
  // or clearly discuss AI/software/app/category topics in title, description, or tags.
  const domainHost = extractDomainHost(params.toolUrl);
  const linksToToolDomain =
    domainHost.length >= 4 &&
    !domainHost.endsWith('github.com') &&
    params.description.toLowerCase().includes(domainHost);

  const hasSoftwareContext = SOFTWARE_OR_AI_CONTEXT_REGEX.test(combinedText);
  const categoryKeywords = extractCategoryKeywords(params.primaryCategory);
  const hasCategoryContext = categoryKeywords.some((kw) => combinedText.includes(kw));

  if (!official && !linksToToolDomain && !hasSoftwareContext && !hasCategoryContext) {
    return { score: -1, isOfficial: false };
  }

  // For single-word tool names (e.g. "Chronicle", "Runway", "Jasper"), require strong
  // AI/software/category confirmation (not just the word "review" in a movie review)
  const isSingleWord = nameLower.split(/\s+/).length === 1;
  if (isSingleWord && !official && !linksToToolDomain) {
    const hasExplicitAiOrSoftware =
      /\b(ai|a\.i\.|artificial intelligence|llm|gpt|software|saas|app|platform|tool|workflow|prompt|automation|workspace|no-code|generator|assistant)\b/i.test(
        combinedText
      );
    if (!hasExplicitAiOrSoftware && !hasCategoryContext) {
      return { score: -1, isOfficial: false };
    }
  }

  let score = 0;

  // 1. Official channel & direct domain-link priority boosts
  if (official) score += 35;
  if (linksToToolDomain) score += 30;
  if (hasCategoryContext) score += 12;

  // Prefer English audio/metadata when language is explicitly provided
  if (params.defaultLanguage && !params.defaultLanguage.toLowerCase().startsWith('en')) {
    score -= 30;
  }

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

  // 5. Balanced recency within the 18-month window
  if (!Number.isNaN(publishedMs)) {
    const ageMonths = (Date.now() - publishedMs) / (1000 * 60 * 60 * 24 * 30);
    if (ageMonths <= 6) score += 12;
    else if (ageMonths <= 12) score += 8;
    else if (ageMonths <= 18) score += 3;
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
      categoryId?: string;
      tags?: string[];
      defaultAudioLanguage?: string;
      defaultLanguage?: string;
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
  const cleanName = tool.tool_name.trim();
  const alreadyHasAi = /\bai\b/i.test(cleanName);
  const isSingleWord = cleanName.split(/\s+/).length === 1;
  // Always include "AI" for single-word or short names (e.g. "Chronicle", "Runway", "Jasper")
  // so YouTube doesn't return movies, games, or unrelated topics.
  const needsAiDisambiguator = !alreadyHasAi && (isSingleWord || cleanName.length <= 10);
  const query = needsAiDisambiguator
    ? `"${cleanName}" AI tutorial OR walkthrough OR "how to use" OR review`
    : `"${cleanName}" tutorial OR walkthrough OR "how to use" OR review`;

  // Restrict to the last 1.5 years (18 months) so only current AI tutorials are returned
  const cutoffIso = new Date(Date.now() - MAX_VIDEO_AGE_MONTHS * 30 * 24 * 60 * 60 * 1000).toISOString();

  const searchUrl = new URL(`${YT_API_BASE}/search`);
  searchUrl.searchParams.set('part', 'id');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('maxResults', '10');
  searchUrl.searchParams.set('order', 'relevance');
  searchUrl.searchParams.set('publishedAfter', cutoffIso);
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
      categoryId: item.snippet?.categoryId,
      tags: item.snippet?.tags,
      defaultLanguage: item.snippet?.defaultAudioLanguage || item.snippet?.defaultLanguage,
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
