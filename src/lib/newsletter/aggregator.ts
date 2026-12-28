import { fetchLatestAINews, fetchTopThisWeek } from '@/lib/news';
import type { NewsArticle } from '@/app/news/page';

/**
 * Aggregates up to 10 AI News Headlines for the newsletter digest
 */
export async function getTopAINewsForNewsletter(limit: number = 10): Promise<NewsArticle[]> {
  try {
    // 1. Fetch top performing articles from the week
    const topArticles = await fetchTopThisWeek(limit);
    if (topArticles && topArticles.length >= limit) {
      return topArticles.slice(0, limit);
    }

    // 2. Fetch latest AI news articles to fill remaining slots up to limit
    const latestArticles = await fetchLatestAINews(limit * 2);
    const combined: NewsArticle[] = [...(topArticles || [])];
    const seenSlugs = new Set(combined.map((a) => a.slug));

    for (const article of latestArticles || []) {
      if (article.slug && !seenSlugs.has(article.slug)) {
        seenSlugs.add(article.slug);
        combined.push(article);
      }
      if (combined.length >= limit) break;
    }

    return combined.slice(0, limit);
  } catch (error) {
    console.error('[Newsletter Aggregator] Error fetching AI news:', error);
    return [];
  }
}
