import { ExternalLink, Globe } from 'lucide-react';
import type { ToolScreenshot } from '@/types/screenshot';
import { formatRelativeDate } from '@/lib/github';

interface ToolPreviewCardProps {
  screenshot: ToolScreenshot;
  toolName: string;
  toolSlug: string;
  toolUrl: string;
  embedded?: boolean;
}

function formatDisplayHost(urlStr: string): string {
  try {
    const u = new URL(urlStr.startsWith('http') ? urlStr : `https://${urlStr}`);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return urlStr;
  }
}

export default function ToolPreviewCard({
  screenshot,
  toolName,
  toolSlug,
  toolUrl,
  embedded = false,
}: ToolPreviewCardProps) {
  if (!screenshot.image_url) return null;

  const displayHost = formatDisplayHost(toolUrl);
  const capturedLabel = formatRelativeDate(screenshot.captured_at);

  return (
    <section
      style={
        embedded
          ? undefined
          : {
              background: 'var(--bg-card)',
              border: 'var(--border-width, 1px) solid var(--border-subtle)',
              borderRadius: '16px',
              padding: '1.75rem 2rem',
            }
      }
    >
      {/* Header — aligned with the preview container */}
      <div
        style={{
          width: '100%',
          maxWidth: embedded ? '740px' : '680px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '0.9rem',
          flexWrap: 'wrap',
        }}
      >
        <p
          style={{
            fontSize: '1.2rem',
            fontWeight: 500,
            color: 'var(--text-primary)',
            letterSpacing: '-0.025em',
            margin: 0,
          }}
        >
          Website Preview
        </p>

        <span
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
          }}
        >
          Updated {capturedLabel}
        </span>
      </div>

      {/* Minimalist Browser Frame wrapping 1280x800 (16:10) WebP Preview */}
      <a
        href={`/go/${toolSlug}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${toolName} website`}
        style={{
          display: 'block',
          width: '100%',
          maxWidth: embedded ? '740px' : '680px',
          minWidth: 0,
          textDecoration: 'none',
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-secondary)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* Browser Chrome Bar */}
        <div
          style={{
            height: '32px',
            padding: '0 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--border-subtle)' }} />
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--border-subtle)' }} />
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--border-subtle)' }} />
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
              minWidth: 0,
              maxWidth: '65%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            <Globe size={11} style={{ opacity: 0.75, flexShrink: 0 }} />
            <span>{displayHost}</span>
          </div>

          <ExternalLink size={12} style={{ color: 'var(--text-muted)', opacity: 0.75, flexShrink: 0 }} />
        </div>

        {/* 16:10 Landing Page Screenshot */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 10',
            background: 'var(--bg-card)',
            overflow: 'hidden',
          }}
        >
          <img
            src={screenshot.image_url}
            alt={`${toolName} landing page preview`}
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
              display: 'block',
            }}
          />
        </div>
      </a>
    </section>
  );
}
