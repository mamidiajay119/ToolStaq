export type HNMatchType = 'domain' | 'name_context';

export interface HNStoryItem {
  object_id: string;
  title: string;
  story_url: string | null;
  hn_url: string;
  points: number;
  num_comments: number;
  author: string | null;
  created_at: string;
  match_type: HNMatchType;
}

export type HNSyncStatus = 'ok' | 'none' | 'blocked' | 'error';

export interface ToolHNDiscussions {
  id: string;
  tool_slug: string;
  tool_name: string;
  stories: HNStoryItem[];
  story_count: number;
  top_points: number;
  total_comments: number;
  status: HNSyncStatus;
  is_pinned: boolean;
  last_error: string | null;
  last_synced_at: string;
  created_at: string;
  updated_at: string;
}
