import { type NextRequest } from 'next/server';
import {
  fetchHNFeed,
  isValidSort,
  isValidTopic,
  isValidWindow,
  sanitizeUserQuery,
} from '@/lib/hn-feed';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const rawTopic = sp.get('topic');
  const rawSort = sp.get('sort');
  const rawWindow = sp.get('window');
  const rawQ = sp.get('q');

  const topic = isValidTopic(rawTopic) ? rawTopic : 'all-ai';
  const sort = isValidSort(rawSort) ? rawSort : 'top';
  const window = isValidWindow(rawWindow) ? rawWindow : sort === 'top' ? '7d' : '30d';
  const q = sanitizeUserQuery(rawQ);

  const result = await fetchHNFeed({ topic, sort, window, q, limit: 30 });

  return Response.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=300',
    },
  });
}
