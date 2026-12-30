export type PHReviewStatus = 'new' | 'matched' | 'queued' | 'added' | 'dismissed';

export interface ProductHuntLaunch {
  id: string;
  ph_id: string;
  slug: string | null;
  name: string;
  tagline: string | null;
  votes_count: number;
  comments_count: number;
  reviews_rating: number | null;
  ph_url: string;
  website_url: string | null;
  canonical_url: string | null;
  canonical_domain: string | null;
  thumbnail_url: string | null;
  topics: string[];
  launched_at: string;
  matched_tool_slug: string | null;
  review_status: PHReviewStatus;
  notified_at: string | null;
  last_synced_at: string;
  created_at: string;
  updated_at: string;
}
