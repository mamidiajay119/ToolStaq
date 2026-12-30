export type ToolScreenshotStatus = 'ok' | 'error' | 'blocked';

export interface ToolScreenshot {
  id: string;
  tool_slug: string;
  tool_name: string;
  source_url: string;
  image_url: string | null;
  file_size_bytes: number | null;
  status: ToolScreenshotStatus;
  consecutive_failures: number;
  last_error: string | null;
  captured_at: string;
}
