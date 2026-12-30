export type GitHubEntityType = 'tool' | 'provider' | 'model';

export type GitHubActivityStatus =
  | 'active'
  | 'maintained'
  | 'stale'
  | 'abandoned'
  | 'archived'
  | 'unknown';

export type GitHubSyncStatus = 'pending' | 'ok' | 'error' | 'unavailable';

export interface GitHubRepoMetrics {
  id: string;
  entity_type: GitHubEntityType;
  entity_slug: string;
  entity_name: string;
  repo_full_name: string;
  repo_url: string;
  verification_method: 'direct_url' | 'homepage_verified' | 'search_verified' | 'manual';
  stars: number | null;
  forks: number | null;
  open_issues: number | null;
  commits_90d: number | null;
  pushed_at: string | null;
  latest_release_tag: string | null;
  latest_release_at: string | null;
  latest_release_url: string | null;
  license_spdx: string | null;
  default_branch: string | null;
  is_archived: boolean;
  activity_status: GitHubActivityStatus;
  sync_status: GitHubSyncStatus;
  consecutive_failures: number;
  last_error: string | null;
  last_synced_at: string | null;
}

/** Lightweight subset attached to Tool cards for directory browsing & sorting */
export interface GitHubRepoSummary {
  repo_full_name: string;
  repo_url: string;
  stars: number;
  activity_status: GitHubActivityStatus;
  pushed_at: string | null;
}
