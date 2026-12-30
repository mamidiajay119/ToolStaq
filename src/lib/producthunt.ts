import { supabase } from './supabase';
import type { ProductHuntLaunch } from '@/types/producthunt';

const PH_GRAPHQL_ENDPOINT = 'https://api.producthunt.com/v2/api/graphql';

// Shared platforms where matching by domain alone would cause false collisions
const SHARED_MATCH_DOMAINS = new Set([
  'github.com',
  'huggingface.co',
  'apps.apple.com',
  'play.google.com',
  'chrome.google.com',
  'chromewebstore.google.com',
  'workspace.google.com',
  'vercel.app',
  'netlify.app',
  'streamlit.app',
  'notion.so',
  'notion.site',
  'x.com',
  'twitter.com',
  'youtube.com',
  'discord.gg',
  'discord.com',
  'gumroad.com',
  'producthunt.com',
  'figma.com',
  'slack.com',
  'shopify.com',
]);

export interface PHGraphQLPost {
  id: string;
  slug: string | null;
  name: string;
  tagline: string | null;
  votesCount: number;
  commentsCount: number;
  reviewsRating: number | null;
  createdAt: string;
  website: string | null;
  url: string;
  thumbnailUrl: string | null;
  topics: string[];
}

interface RawPHNode {
  id?: string;
  slug?: string | null;
  name?: string;
  tagline?: string | null;
  votesCount?: number;
  commentsCount?: number;
  reviewsRating?: number | null;
  createdAt?: string;
  website?: string | null;
  url?: string;
  thumbnail?: { url?: string | null } | null;
  topics?: {
    edges?: Array<{ node?: { name?: string | null } | null }>;
  } | null;
}

interface RawPHResponse {
  data?: {
    posts?: {
      edges?: Array<{ node?: RawPHNode | null }>;
    } | null;
  };
  errors?: Array<{ message: string }>;
}

const GET_AI_LAUNCHES_QUERY = `
  query GetAITools($postedAfter: DateTime, $first: Int) {
    posts(topic: "artificial-intelligence", order: VOTES, postedAfter: $postedAfter, first: $first) {
      edges {
        node {
          id
          slug
          name
          tagline
          votesCount
          commentsCount
          reviewsRating
          createdAt
          website
          url
          thumbnail {
            url
          }
          topics(first: 5) {
            edges {
              node {
                name
              }
            }
          }
        }
      }
    }
  }
`;

export async function fetchProductHuntAILaunches(params: {
  token: string;
  postedAfterISO: string;
  first?: number;
}): Promise<PHGraphQLPost[]> {
  const first = Math.min(Math.max(1, params.first ?? 20), 30);

  const res = await fetch(PH_GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.token}`,
      'User-Agent': 'ToolStaq-PHSync/1.0 (+https://toolstaq.com)',
    },
    body: JSON.stringify({
      query: GET_AI_LAUNCHES_QUERY,
      variables: {
        postedAfter: params.postedAfterISO,
        first,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Product Hunt GraphQL HTTP ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as RawPHResponse;
  if (json.errors && json.errors.length > 0 && !json.data?.posts) {
    throw new Error(`Product Hunt GraphQL error: ${json.errors[0].message}`);
  }

  const edges = json.data?.posts?.edges ?? [];
  const posts: PHGraphQLPost[] = [];

  for (const edge of edges) {
    const node = edge?.node;
    if (!node?.id || !node?.name || !node?.url) continue;

    const topics = (node.topics?.edges ?? [])
      .map((t) => t?.node?.name?.trim())
      .filter((n): n is string => Boolean(n));

    posts.push({
      id: String(node.id),
      slug: node.slug ?? null,
      name: node.name.trim(),
      tagline: node.tagline?.trim() ?? null,
      votesCount: Math.max(0, Number(node.votesCount ?? 0)),
      commentsCount: Math.max(0, Number(node.commentsCount ?? 0)),
      reviewsRating:
        typeof node.reviewsRating === 'number' && node.reviewsRating > 0
          ? Number(node.reviewsRating.toFixed(2))
          : null,
      createdAt: node.createdAt || new Date().toISOString(),
      website: node.website ?? null,
      url: node.url,
      thumbnailUrl: node.thumbnail?.url ?? null,
      topics,
    });
  }

  return posts;
}

// ── URL Resolution & Domain Normalization ─────────────────────

export function stripTrackingParams(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const paramsToDelete: string[] = [];
    parsed.searchParams.forEach((_, key) => {
      const k = key.toLowerCase();
      if (k === 'ref' || k.startsWith('utm_') || k === 'via') {
        paramsToDelete.push(key);
      }
    });
    for (const k of paramsToDelete) {
      parsed.searchParams.delete(k);
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return rawUrl;
  }
}

export function extractMatchableDomain(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
    const host = new URL(normalized).hostname.replace(/^www\./i, '').toLowerCase();
    if (!host || SHARED_MATCH_DOMAINS.has(host)) return null;
    if (Array.from(SHARED_MATCH_DOMAINS).some((shared) => host.endsWith(`.${shared}`))) {
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

export function normalizeToolNameKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Product Hunt's `website` field is usually a tracking redirect (producthunt.com/r/...).
 * Resolves the Location header with a short timeout so we get the real product domain.
 */
export async function resolveProductHuntWebsite(websiteUrl: string | null): Promise<{
  canonicalUrl: string | null;
  canonicalDomain: string | null;
}> {
  if (!websiteUrl) return { canonicalUrl: null, canonicalDomain: null };

  let resolvedUrl = websiteUrl;
  try {
    const host = new URL(websiteUrl).hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'producthunt.com') {
      const res = await fetch(websiteUrl, {
        method: 'HEAD',
        redirect: 'manual',
        headers: { 'User-Agent': 'ToolStaq-PHSync/1.0 (+https://toolstaq.com)' },
        signal: AbortSignal.timeout(4000),
      });

      const location = res.headers.get('location');
      if (location) {
        resolvedUrl = new URL(location, websiteUrl).toString();
      } else if (res.status === 405 || res.status === 403) {
        const getRes = await fetch(websiteUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: { 'User-Agent': 'ToolStaq-PHSync/1.0 (+https://toolstaq.com)' },
          signal: AbortSignal.timeout(4000),
        });
        const getLoc = getRes.headers.get('location');
        if (getLoc) {
          resolvedUrl = new URL(getLoc, websiteUrl).toString();
        }
      }
    }
  } catch {
    // Keep original URL if redirect resolution times out or fails
  }

  const canonicalUrl = stripTrackingParams(resolvedUrl);
  const canonicalDomain = extractMatchableDomain(canonicalUrl);
  return { canonicalUrl, canonicalDomain };
}

// ── Supabase Read Helper (Safe when table doesn't exist yet) ─

export async function getProductHuntLaunchByToolSlug(
  toolSlug: string
): Promise<ProductHuntLaunch | null> {
  const { data, error } = await supabase
    .from('ph_launches')
    .select('*')
    .eq('matched_tool_slug', toolSlug)
    .order('votes_count', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error(`[producthunt] Error fetching PH launch for ${toolSlug}:`, error.message);
    }
    return null;
  }

  return (data as ProductHuntLaunch) ?? null;
}
