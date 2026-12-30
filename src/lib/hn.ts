import { supabase } from './supabase';
import type { HNStoryItem, ToolHNDiscussions } from '@/types/hn';

const HN_ALGOLIA_SEARCH_URL = 'https://hn.algolia.com/api/v1/search';
const MAX_STORIES_PER_TOOL = 5;
const MIN_DOMAIN_POINTS = 15;
const MIN_NAME_CONTEXT_POINTS = 30;

// Shared hosting/platform domains where domain-only HN search would pull unrelated stories
const SHARED_HOST_DOMAINS = new Set([
  'github.com',
  'huggingface.co',
  'apps.apple.com',
  'play.google.com',
  'chrome.google.com',
  'chromewebstore.google.com',
  'workspace.google.com',
  'colab.research.google.com',
  'vercel.app',
  'netlify.app',
  'streamlit.app',
  'onrender.com',
  'railway.app',
  'fly.dev',
  'replit.com',
  'substack.com',
  'medium.com',
  'notion.so',
  'notion.site',
  'x.com',
  'twitter.com',
  'youtube.com',
  'youtu.be',
  'discord.gg',
  'discord.com',
  't.me',
  'slack.com',
  'figma.com',
  'gumroad.com',
  'producthunt.com',
]);

// Generic single-word names that collide heavily on HN without explicit AI/Launch context
const GENERIC_SINGLE_WORDS = new Set([
  'arc',
  'bolt',
  'cursor',
  'linear',
  'notion',
  'runway',
  'jasper',
  'spark',
  'prism',
  'pulse',
  'nova',
  'echo',
  'atlas',
  'apex',
  'flow',
  'wave',
  'mind',
  'muse',
  'loom',
  'quill',
  'scout',
  'pilot',
  'relay',
  'shift',
  'craft',
  'frame',
  'glide',
  'pitch',
  'coda',
  'clay',
  'copy',
  'write',
  'voice',
  'otter',
  'gamma',
  'tome',
  'poe',
  'pi',
  'you',
  'ray',
  'tab',
  'zed',
  'warp',
  'mint',
  'sage',
  'opal',
  'aura',
  'krea',
  'luma',
  'suno',
  'udio',
]);

interface AlgoliaHNHit {
  objectID: string;
  title?: string | null;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  author?: string | null;
  created_at?: string | null;
  _tags?: string[];
}

interface AlgoliaHNResponse {
  hits?: AlgoliaHNHit[];
}

export interface ToolHNInput {
  slug: string;
  tool_name: string;
  url: string;
  primary_category?: string | null;
}

interface ParsedTargetUrl {
  host: string | null;
  githubRepoPath: string | null; // e.g. "owner/repo"
  isSharedHost: boolean;
}

function parseTargetUrl(rawUrl: string | null | undefined): ParsedTargetUrl {
  if (!rawUrl) return { host: null, githubRepoPath: null, isSharedHost: false };
  try {
    const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'github.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const repoPath = `${segments[0]}/${segments[1]}`.toLowerCase();
        return { host, githubRepoPath: repoPath, isSharedHost: true };
      }
      return { host, githubRepoPath: null, isSharedHost: true };
    }

    const isSharedHost =
      SHARED_HOST_DOMAINS.has(host) ||
      Array.from(SHARED_HOST_DOMAINS).some((shared) => host.endsWith(`.${shared}`));

    return { host, githubRepoPath: null, isSharedHost };
  } catch {
    return { host: null, githubRepoPath: null, isSharedHost: false };
  }
}

function urlMatchesTarget(hitUrl: string | null | undefined, target: ParsedTargetUrl): boolean {
  if (!hitUrl || !target.host) return false;
  try {
    const parsed = new URL(hitUrl);
    const hitHost = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (target.githubRepoPath) {
      if (hitHost !== 'github.com') return false;
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length < 2) return false;
      return `${segments[0]}/${segments[1]}`.toLowerCase() === target.githubRepoPath;
    }

    if (target.isSharedHost) return false;
    return hitHost === target.host || hitHost.endsWith(`.${target.host}`);
  } catch {
    return false;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function titleContainsWholeName(title: string, toolName: string): boolean {
  const cleanName = toolName.trim();
  if (cleanName.length < 2) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(cleanName)}([^a-z0-9]|$)`, 'i');
  return pattern.test(title);
}

const STRONG_AI_OR_LAUNCH_REGEX =
  /\b(show hn|launch hn|ai|llm|llms|gpt|chatgpt|claude|gemini|openai|anthropic|agent|agents|agentic|copilot|rag|diffusion|generative|neural|model|models|whisper|tts|stt|transcription|prompt|prompts|ide|code editor|coding assistant|machine learning)\b/i;

function extractCategoryKeywords(category: string | null | undefined): string[] {
  if (!category) return [];
  const stop = new Set(['ai', 'and', 'for', 'the', 'tool', 'tools', 'app', 'platform']);
  return category
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !stop.has(w));
}

function isNameContextMatch(
  hit: AlgoliaHNHit,
  tool: ToolHNInput,
  target: ParsedTargetUrl
): boolean {
  const title = (hit.title || '').trim();
  if (!title) return false;

  // Must mention the exact tool name as a whole word/phrase
  if (!titleContainsWholeName(title, tool.tool_name)) return false;

  // If the story URL also matches the tool's domain, it's definitely relevant
  if (urlMatchesTarget(hit.url, target)) return true;

  const words = tool.tool_name.trim().split(/\s+/);
  const isSingleWord = words.length === 1;
  const lowerName = tool.tool_name.trim().toLowerCase();
  const isAmbiguous =
    isSingleWord && (lowerName.length <= 7 || GENERIC_SINGLE_WORDS.has(lowerName));

  // Strong AI / Show HN / Launch HN context passes even for shorter names
  if (STRONG_AI_OR_LAUNCH_REGEX.test(title)) {
    return true;
  }

  // For ambiguous single-word names, require explicit AI/Launch context above
  if (isAmbiguous) {
    return false;
  }

  // For multi-word or distinctive brand names, allow category keyword match
  const catKeywords = extractCategoryKeywords(tool.primary_category);
  const lowerTitle = title.toLowerCase();
  if (catKeywords.some((kw) => lowerTitle.includes(kw))) {
    return true;
  }

  return false;
}

async function queryAlgoliaHN(params: Record<string, string>): Promise<AlgoliaHNHit[]> {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${HN_ALGOLIA_SEARCH_URL}?${qs.toString()}`, {
    headers: {
      'User-Agent': 'ToolStaq-HNSync/1.0 (+https://toolstaq.com)',
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`HN Algolia HTTP ${res.status}: ${body.slice(0, 160)}`);
  }

  const data = (await res.json()) as AlgoliaHNResponse;
  return Array.isArray(data.hits) ? data.hits : [];
}

function toStoryItem(hit: AlgoliaHNHit, matchType: 'domain' | 'name_context'): HNStoryItem | null {
  const title = (hit.title || '').trim();
  if (!hit.objectID || !title) return null;

  return {
    object_id: String(hit.objectID),
    title,
    story_url: hit.url || null,
    hn_url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    points: Math.max(0, Number(hit.points ?? 0)),
    num_comments: Math.max(0, Number(hit.num_comments ?? 0)),
    author: hit.author || null,
    created_at: hit.created_at || new Date().toISOString(),
    match_type: matchType,
  };
}

/**
 * Searches Hacker News (Algolia) for high-confidence discussions about an AI tool.
 * Tier 1: Domain / GitHub repo URL match (highest precision).
 * Tier 2: Exact title + AI/category context fallback when Tier 1 has < 3 results.
 */
export async function searchHNDiscussionsForTool(tool: ToolHNInput): Promise<{
  stories: HNStoryItem[];
  topPoints: number;
  totalComments: number;
}> {
  const target = parseTargetUrl(tool.url);
  const byId = new Map<string, HNStoryItem>();

  // ── Tier 1: Domain / GitHub Repo URL match ──────────────────
  if (target.githubRepoPath) {
    const hits = await queryAlgoliaHN({
      query: `github.com/${target.githubRepoPath}`,
      tags: 'story',
      restrictSearchableAttributes: 'url',
      numericFilters: `points>=${MIN_DOMAIN_POINTS}`,
      hitsPerPage: '15',
    });

    for (const hit of hits) {
      if (!urlMatchesTarget(hit.url, target)) continue;
      const item = toStoryItem(hit, 'domain');
      if (item) byId.set(item.object_id, item);
    }
  } else if (target.host && !target.isSharedHost) {
    const hits = await queryAlgoliaHN({
      query: target.host,
      tags: 'story',
      restrictSearchableAttributes: 'url',
      numericFilters: `points>=${MIN_DOMAIN_POINTS}`,
      hitsPerPage: '15',
    });

    for (const hit of hits) {
      if (!urlMatchesTarget(hit.url, target)) continue;
      const item = toStoryItem(hit, 'domain');
      if (item) byId.set(item.object_id, item);
    }
  }

  // ── Tier 2: Title + AI/context fallback (only if < 3 domain hits) ──
  const cleanName = tool.tool_name.trim();
  if (byId.size < 3 && cleanName.length >= 3) {
    const words = cleanName.split(/\s+/);
    const isAmbiguous =
      words.length === 1 &&
      (cleanName.length <= 7 || GENERIC_SINGLE_WORDS.has(cleanName.toLowerCase()));

    // For ambiguous single words, include "AI" in the search query to improve recall of AI threads
    const searchQuery = isAmbiguous ? `"${cleanName}" AI` : `"${cleanName}"`;

    const hits = await queryAlgoliaHN({
      query: searchQuery,
      tags: 'story',
      restrictSearchableAttributes: 'title',
      numericFilters: `points>=${MIN_NAME_CONTEXT_POINTS}`,
      hitsPerPage: '15',
    });

    for (const hit of hits) {
      if (byId.has(String(hit.objectID))) continue;
      if (!isNameContextMatch(hit, tool, target)) continue;
      const item = toStoryItem(hit, 'name_context');
      if (item) byId.set(item.object_id, item);
    }
  }

  // 1. Pick the top 5 highest-signal threads (domain boost + points + comments)
  // 2. Order the selected threads newest-first so recent discussions appear on top
  const ranked = Array.from(byId.values())
    .sort((a, b) => {
      const scoreA = a.points + a.num_comments * 0.5 + (a.match_type === 'domain' ? 40 : 0);
      const scoreB = b.points + b.num_comments * 0.5 + (b.match_type === 'domain' ? 40 : 0);
      return scoreB - scoreA;
    })
    .slice(0, MAX_STORIES_PER_TOOL)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const topPoints = ranked.reduce((max, s) => Math.max(max, s.points), 0);
  const totalComments = ranked.reduce((sum, s) => sum + s.num_comments, 0);

  return { stories: ranked, topPoints, totalComments };
}

// ── Supabase Read Helper (Safe when table doesn't exist yet) ─

export async function getToolHNDiscussionsBySlug(
  toolSlug: string
): Promise<ToolHNDiscussions | null> {
  const { data, error } = await supabase
    .from('tool_hn_discussions')
    .select('*')
    .eq('tool_slug', toolSlug)
    .eq('status', 'ok')
    .gt('story_count', 0)
    .maybeSingle();

  if (error) {
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error(`[hn] Error fetching HN discussions for ${toolSlug}:`, error.message);
    }
    return null;
  }

  if (!data) return null;

  const stories = Array.isArray(data.stories) ? (data.stories as HNStoryItem[]) : [];
  if (stories.length === 0) return null;

  return {
    ...(data as ToolHNDiscussions),
    stories,
  };
}
