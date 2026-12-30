export type ToolVideoStatus = 'ok' | 'none' | 'blocked' | 'error';

export interface ToolVideo {
  id: string;
  tool_slug: string;
  tool_name: string;
  video_id: string | null;
  title: string | null;
  channel_title: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  view_count: number | null;
  like_count: number | null;
  thumbnail_url: string | null;
  relevance_score: number;
  status: ToolVideoStatus;
  is_pinned: boolean;
  last_error: string | null;
  last_synced_at: string;
}
