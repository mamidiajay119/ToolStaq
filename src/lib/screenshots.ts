import { getServiceRoleClient, supabase } from './supabase';
import type { ToolScreenshot } from '@/types/screenshot';

const BROWSERLESS_ENDPOINT = 'https://production-sfo.browserless.io/screenshot';
const STORAGE_BUCKET = 'tool-screenshots';
const MIN_VALID_BYTES = 5_000; // Reject tiny blank/error captures

export class BrowserlessQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BrowserlessQuotaError';
  }
}

/**
 * Captures a 1280x800 above-the-fold WebP screenshot of a tool's landing page via Browserless.
 */
export async function captureToolScreenshot(
  targetUrl: string,
  browserlessToken: string
): Promise<Uint8Array> {
  const normalizedUrl = targetUrl.startsWith('http') ? targetUrl : `https://${targetUrl}`;

  const res = await fetch(
    `${BROWSERLESS_ENDPOINT}?token=${encodeURIComponent(browserlessToken)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: normalizedUrl,
        bestAttempt: true,
        options: {
          type: 'webp',
          quality: 80,
          fullPage: false,
        },
        viewport: {
          width: 1280,
          height: 800,
        },
        gotoOptions: {
          waitUntil: 'networkidle2',
          timeout: 20000,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (res.status === 402 || res.status === 429) {
      throw new BrowserlessQuotaError(`Browserless HTTP ${res.status}: ${errText.slice(0, 150)}`);
    }
    throw new Error(`Browserless HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('image/')) {
    throw new Error(`Unexpected Browserless content-type: ${contentType}`);
  }

  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.byteLength < MIN_VALID_BYTES) {
    throw new Error(`Captured screenshot too small (${bytes.byteLength} bytes — likely blank or blocked)`);
  }

  return bytes;
}

/**
 * Uploads the WebP screenshot to Supabase Storage (overwriting in place) and returns its public CDN URL.
 */
export async function uploadToolScreenshot(
  toolSlug: string,
  imageBytes: Uint8Array
): Promise<string> {
  const client = getServiceRoleClient();
  const filePath = `${toolSlug}.webp`;

  const { error } = await client.storage.from(STORAGE_BUCKET).upload(filePath, imageBytes, {
    contentType: 'image/webp',
    cacheControl: '2592000', // 30 days browser/CDN cache
    upsert: true,
  });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  // Append version query param so updated screenshots bust CDN/browser cache cleanly
  return `${data.publicUrl}?v=${Date.now()}`;
}

/**
 * Reads a tool's verified screenshot metadata for Server Component rendering.
 * Gracefully returns null if the migration hasn't been applied yet or no screenshot exists.
 */
export async function getToolScreenshotBySlug(toolSlug: string): Promise<ToolScreenshot | null> {
  const { data, error } = await supabase
    .from('tool_screenshots')
    .select('*')
    .eq('tool_slug', toolSlug)
    .eq('status', 'ok')
    .not('image_url', 'is', null)
    .maybeSingle();

  if (error) {
    if (!error.message.includes('does not exist') && !error.message.includes('schema cache')) {
      console.error(`[screenshots] Error fetching screenshot for ${toolSlug}:`, error.message);
    }
    return null;
  }

  return (data as ToolScreenshot) ?? null;
}
