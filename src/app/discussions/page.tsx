import type { Metadata } from 'next';
import { fetchHNFeed, HN_TOPICS } from '@/lib/hn-feed';
import { getAbsoluteUrl } from '@/lib/siteConfig';
import DiscussionsClient from './DiscussionsClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Developer Discussions (Hacker News) — toolstaq',
  description:
    'Browse the top and latest Artificial Intelligence, LLM, AI coding, and Show HN discussions from Hacker News — cross-linked with ToolStaq tool reviews.',
  alternates: {
    canonical: getAbsoluteUrl('/discussions'),
  },
  openGraph: {
    title: 'AI Developer Discussions | toolstaq',
    description:
      'Top and latest AI, LLM, Agents, Open Source, and Show HN discussions from Hacker News.',
    url: getAbsoluteUrl('/discussions'),
  },
};

export default async function DiscussionsPage() {
  const initialFeed = await fetchHNFeed({
    topic: 'all-ai',
    sort: 'top',
    window: '7d',
    limit: 30,
  });

  return <DiscussionsClient initialFeed={initialFeed} topics={HN_TOPICS} />;
}
