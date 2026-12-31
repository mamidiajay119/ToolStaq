import { getAllTools } from './tools';

const HN_ALGOLIA_SEARCH = 'https://hn.algolia.com/api/v1/search';
const HN_ALGOLIA_SEARCH_BY_DATE = 'https://hn.algolia.com/api/v1/search_by_date';

export type HNTopicId = 'all-ai' | 'show-hn' | 'coding' | 'agents' | 'open-source' | 'models';
export type HNFeedSort = 'top' | 'latest';
export type HNFeedWindow = '24h' | '7d' | '30d' | 'all';

export interface HNTopicConfig {
  id: HNTopicId;
  label: string;
  description: string;
  query: string;
  tags: string;
  minPointsTop: number;
  minPointsLatest: number;
}

export const HN_TOPICS: HNTopicConfig[] = [
  {
    id: 'all-ai',
    label: 'All AI',
    description: 'Top & latest artificial intelligence discussions across Hacker News',
    query: 'AI',
    tags: 'story',
    minPointsTop: 30,
    minPointsLatest: 10,
  },
  {
    id: 'show-hn',
    label: 'Show HN',
    description: 'Newly launched AI tools, open-source projects, and developer demos',
    query: 'AI',
    tags: 'show_hn',
    minPointsTop: 15,
    minPointsLatest: 5,
  },
  {
    id: 'coding',
    label: 'AI Coding',
    description: 'Coding agents, AI IDEs, Cursor, Claude Code, Copilot, and dev workflows',
    query: 'Cursor OR "Claude Code" OR Copilot OR "coding agent" OR "AI coding"',
    tags: 'story',
    minPointsTop: 20,
    minPointsLatest: 8,
  },
  {
    id: 'agents',
    label: 'Agents & MCP',
    description: 'Autonomous AI agents, Model Context Protocol (MCP), and tool use',
    query: '"AI agent" OR "AI agents" OR MCP OR agentic',
    tags: 'story',
    minPointsTop: 20,
    minPointsLatest: 8,
  },
  {
    id: 'open-source',
    label: 'Open Source',
    description: 'Local LLMs, open weights, Ollama, DeepSeek, Llama, and vLLM',
    query: 'Ollama OR DeepSeek OR Llama OR vLLM OR "open weights" OR "local LLM"',
    tags: 'story',
    minPointsTop: 20,
    minPointsLatest: 8,
  },
  {
    id: 'models',
    label: 'Frontier Models',
    description: 'OpenAI, Anthropic, Claude, Gemini, reasoning models, and benchmarks',
    query: 'OpenAI OR Anthropic OR Claude OR Gemini OR GPT OR LLM',
    tags: 'story',
    minPointsTop: 30,
    minPointsLatest: 10,
  },
];

const TOPIC_MAP = new Map<HNTopicId, HNTopicConfig>(HN_TOPICS.map((t) => [t.id, t]));

export interface HNFeedStory {
  object_id: string;
  title: string;
  story_url: string | null;
  domain: string | null;
  hn_url: string;
  points: number;
  num_comments: number;
  author: string | null;
  created_at: string;
  is_show_hn: boolean;
  matched_tool: {
    slug: string;
    name: string;
    primary_category: string;
  } | null;
}

export interface HNFeedResult {
  topic: HNTopicId;
  sort: HNFeedSort;
  window: HNFeedWindow;
  query: string;
  stories: HNFeedStory[];
  fetchedAt: string;
}

interface RawAlgoliaHit {
  objectID?: string;
  title?: string | null;
  url?: string | null;
  points?: number | null;
  num_comments?: number | null;
  author?: string | null;
  created_at?: string | null;
  _tags?: string[];
}

interface RawAlgoliaResponse {
  hits?: RawAlgoliaHit[];
}

// Whole-word AI filter so Algolia prefix matching on "AI" never matches "airstrikes", "airline", etc.
const AI_TOPIC_TITLE_REGEX =
  /\b(ai|a\.i\.|artificial intelligence|llm|llms|gpt|chatgpt|claude|gemini|openai|anthropic|deepmind|mistral|deepseek|llama|ollama|vllm|agent|agents|agentic|mcp|copilot|cursor|perplexity|windsurf|lovable|midjourney|elevenlabs|diffusion|neural|machine learning|deep learning|open weights|transformer|inference|embeddings|rag|vibe coding|coding agent|prompt|prompts)\b/i;

const SHARED_DOMAINS = new Set([
  'github.com',
  'huggingface.co',
  'arxiv.org',
  'youtube.com',
  'youtu.be',
  'x.com',
  'twitter.com',
  'medium.com',
  'substack.com',
  'reddit.com',
  'wikipedia.org',
  'nytimes.com',
  'theverge.com',
  'techcrunch.com',
  'bloomberg.com',
  'reuters.com',
  'wired.com',
  'arstechnica.com',
  'bloomberg.com',
  'wsj.com',
  'ft.com',
  'bbc.com',
  'bbc.co.uk',
  'theguardian.com',
  'vercel.app',
  'netlify.app',
  'notion.so',
  'notion.site',
  'google.com',
  'docs.google.com',
  'colab.research.google.com',
  'apps.apple.com',
  'play.google.com',
]);

// Common words that shouldn't auto-link to a ToolStaq tool by title mention alone
const AMBIGUOUS_TOOL_NAMES = new Set([
  'write', 'voice', 'build', 'frame', 'shift', 'craft', 'pitch', 'spark',
  'pulse', 'atlas', 'alpha', 'agent', 'model', 'focus', 'scale', 'prime',
  'smart', 'super', 'magic', 'quick', 'cloud', 'stack', 'hello', 'world',
  'light', 'clear', 'clean', 'story', 'video', 'audio', 'image', 'music',
  'email', 'sales', 'legal', 'learn', 'study', 'guide', 'tutor', 'coach',
  'notes', 'board', 'chart', 'graph', 'table', 'sheet', 'slide', 'forms',
  'check', 'guard', 'trust', 'trace', 'audit', 'query', 'index', 'fetch',
  'parse', 'crawl', 'proxy', 'cache', 'queue', 'batch', 'event', 'state',
  'store', 'vault', 'token', 'chain', 'orbit', 'radar', 'prism', 'nexus',
  'forge', 'pixel', 'layer', 'brush', 'paint', 'draft', 'quill', 'verse',
  'sound', 'sense', 'think', 'brain', 'logic', 'proof', 'truth', 'signal',
  'vector', 'matrix', 'kernel', 'neural', 'linear', 'motion', 'memory',
  'search', 'browse', 'studio', 'writer', 'reader', 'editor', 'helper',
  'worker', 'runner', 'server', 'client', 'router', 'bridge', 'portal',
  'canvas', 'render', 'filter', 'stream', 'beacon', 'compass', 'anchor',
  'chronicle', 'jasper', 'runway', 'otter', 'gamma', 'poe', 'pi', 'you',
  'arc', 'bolt', 'loom', 'coda', 'clay', 'zed', 'warp', 'mint', 'sage',
]);

export function isValidTopic(val: string | null | undefined): val is HNTopicId {
  return Boolean(val && TOPIC_MAP.has(val as HNTopicId));
}

export function isValidSort(val: string | null | undefined): val is HNFeedSort {
  return val === 'top' || val === 'latest';
}

export function isValidWindow(val: string | null | undefined): val is HNFeedWindow {
  return val === '24h' || val === '7d' || val === '30d' || val === 'all';
}

export function sanitizeUserQuery(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/[<>`{}[\]\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function isSafeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractHost(urlStr: string | null): string | null {
  if (!urlStr) return null;
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return null;
  }
}

function getWindowCutoffSeconds(window: HNFeedWindow): number | null {
  const nowSec = Math.floor(Date.now() / 1000);
  switch (window) {
    case '24h':
      return nowSec - 24 * 60 * 60;
    case '7d':
      return nowSec - 7 * 24 * 60 * 60;
    case '30d':
      return nowSec - 30 * 24 * 60 * 60;
    default:
      return null;
  }
}

interface LightweightToolMatch {
  slug: string;
  name: string;
  primary_category: string;
  lowerName: string;
  isRecommended: boolean;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buildToolMatcher(): Promise<{
  matchStory: (title: string, host: string | null) => HNFeedStory['matched_tool'];
}> {
  try {
    const tools = await getAllTools();
    const byDomain = new Map<string, LightweightToolMatch>();
    const titleCandidates: LightweightToolMatch[] = [];

    for (const t of tools) {
      const entry: LightweightToolMatch = {
        slug: t.slug,
        name: t.tool_name,
        primary_category: t.primary_category,
        lowerName: t.tool_name.trim().toLowerCase(),
        isRecommended: Boolean(t.is_recommended),
      };

      const host = extractHost(isSafeHttpUrl(t.url));
      if (host && !SHARED_DOMAINS.has(host) && !byDomain.has(host)) {
        byDomain.set(host, entry);
      }

      // Only allow title-based matching for recommended tools or distinctive names (>= 6 chars)
      if (
        entry.lowerName.length >= 4 &&
        !AMBIGUOUS_TOOL_NAMES.has(entry.lowerName) &&
        (entry.isRecommended || entry.lowerName.length >= 6)
      ) {
        titleCandidates.push(entry);
      }
    }

    // Prefer recommended & longer names first so "Claude Code" beats "Claude"
    titleCandidates.sort((a, b) => {
      if (a.isRecommended !== b.isRecommended) return a.isRecommended ? -1 : 1;
      return b.lowerName.length - a.lowerName.length;
    });

    // Limit title scan set to top ~450 tools (all recommended + distinctive names) for fast matching
    const fastCandidates = titleCandidates.slice(0, 450);

    return {
      matchStory(title: string, host: string | null) {
        if (host && !SHARED_DOMAINS.has(host)) {
          const direct = byDomain.get(host);
          if (direct) {
            return {
              slug: direct.slug,
              name: direct.name,
              primary_category: direct.primary_category,
            };
          }
        }

        const lowerTitle = title.toLowerCase();
        for (const cand of fastCandidates) {
          if (!lowerTitle.includes(cand.lowerName)) continue;
          const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(cand.lowerName)}([^a-z0-9]|$)`, 'i');
          if (re.test(title)) {
            return {
              slug: cand.slug,
              name: cand.name,
              primary_category: cand.primary_category,
            };
          }
        }

        return null;
      },
    };
  } catch (err) {
    console.error('[hn-feed] Failed to build tool matcher:', err);
    return { matchStory: () => null };
  }
}

export async function fetchHNFeed(params: {
  topic?: HNTopicId;
  sort?: HNFeedSort;
  window?: HNFeedWindow;
  q?: string;
  limit?: number;
}): Promise<HNFeedResult> {
  const topic: HNTopicId = params.topic && TOPIC_MAP.has(params.topic) ? params.topic : 'all-ai';
  const sort: HNFeedSort = params.sort === 'latest' ? 'latest' : 'top';
  const window: HNFeedWindow = params.window ?? (sort === 'top' ? '7d' : '30d');
  const userQuery = sanitizeUserQuery(params.q);
  const limit = Math.min(Math.max(5, params.limit ?? 30), 40);

  const cfg = TOPIC_MAP.get(topic)!;
  const endpoint = sort === 'latest' ? HN_ALGOLIA_SEARCH_BY_DATE : HN_ALGOLIA_SEARCH;

  const queryStr = userQuery ? userQuery : cfg.query;
  const numericFilters: string[] = [];

  // Filter out 1-point noise unless user explicitly searched a niche term
  const minPoints = userQuery
    ? sort === 'latest'
      ? 3
      : 10
    : sort === 'latest'
      ? cfg.minPointsLatest
      : cfg.minPointsTop;
  numericFilters.push(`points>=${minPoints}`);

  const cutoff = getWindowCutoffSeconds(window);
  if (cutoff !== null) {
    numericFilters.push(`created_at_i>=${cutoff}`);
  }

  const qs = new URLSearchParams({
    query: queryStr,
    tags: cfg.tags,
    numericFilters: numericFilters.join(','),
    // Fetch extra hits when applying whole-word AI filter so we still return up to `limit` clean stories
    hitsPerPage: String(Math.min(50, limit + 15)),
  });

  try {
    const [res, matcher] = await Promise.all([
      fetch(`${endpoint}?${qs.toString()}`, {
        headers: {
          'User-Agent': 'ToolStaq-HNFeed/1.0 (+https://toolstaq.com)',
          Accept: 'application/json',
        },
        next: { revalidate: 900 }, // 15-minute cache
        signal: AbortSignal.timeout(5000),
      }),
      buildToolMatcher(),
    ]);

    if (!res.ok) {
      console.error(`[hn-feed] Algolia HTTP ${res.status}`);
      return {
        topic,
        sort,
        window,
        query: userQuery,
        stories: [],
        fetchedAt: new Date().toISOString(),
      };
    }

    const data = (await res.json()) as RawAlgoliaResponse;
    const seen = new Set<string>();
    const stories: HNFeedStory[] = [];

    for (const hit of data.hits ?? []) {
      const id = hit.objectID ? String(hit.objectID) : '';
      const title = (hit.title || '').trim();
      if (!id || !title || seen.has(id)) continue;

      // For preset AI topics (not custom user search), enforce whole-word AI signal
      // so Algolia prefix matching on "AI" never lets through "airstrikes", "airlines", etc.
      if (!userQuery && (topic === 'all-ai' || topic === 'show-hn') && !AI_TOPIC_TITLE_REGEX.test(title)) {
        continue;
      }

      seen.add(id);

      const safeUrl = isSafeHttpUrl(hit.url);
      const domain = extractHost(safeUrl);
      const isShowHn =
        Boolean(hit._tags?.includes('show_hn')) || /^show hn:/i.test(title);

      stories.push({
        object_id: id,
        title,
        story_url: safeUrl,
        domain,
        hn_url: `https://news.ycombinator.com/item?id=${id}`,
        points: Math.max(0, Number(hit.points ?? 0)),
        num_comments: Math.max(0, Number(hit.num_comments ?? 0)),
        author: hit.author || null,
        created_at: hit.created_at || new Date().toISOString(),
        is_show_hn: isShowHn,
        matched_tool: matcher.matchStory(title, domain),
      });
      if (stories.length >= limit) break;
    }

    return {
      topic,
      sort,
      window,
      query: userQuery,
      stories,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error('[hn-feed] Fetch failed:', err);
    return {
      topic,
      sort,
      window,
      query: userQuery,
      stories: [],
      fetchedAt: new Date().toISOString(),
    };
  }
}
