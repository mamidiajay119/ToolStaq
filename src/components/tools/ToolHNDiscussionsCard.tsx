import { ArrowUp, MessageSquare, ExternalLink } from 'lucide-react';
import type { ToolHNDiscussions } from '@/types/hn';
import { formatCompactNumber, formatRelativeDate } from '@/lib/github';

interface ToolHNDiscussionsCardProps {
  discussions: ToolHNDiscussions;
  toolName: string;
}

function HackerNewsMark({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '4px',
        background: '#ff6600',
        color: '#ffffff',
        fontSize: `${Math.round(size * 0.68)}px`,
        fontWeight: 700,
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      Y
    </span>
  );
}

export default function ToolHNDiscussionsCard({
  discussions,
  toolName,
}: ToolHNDiscussionsCardProps) {
  const visibleStories = [...discussions.stories]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);
  if (visibleStories.length === 0) return null;

  const hnSearchUrl = `https://hn.algolia.com/?q=${encodeURIComponent(toolName)}`;

  return (
    <div
      className="glass-card"
      style={{
        padding: '1.5rem',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      <style>{`
        .hn-story-row {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 10px 12px;
          border-radius: 10px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          text-decoration: none;
          transition: border-color 150ms ease, transform 150ms ease;
        }
        .hn-story-row:hover {
          border-color: rgba(255, 102, 0, 0.45);
          transform: translateY(-1px);
        }
        .hn-story-title {
          font-size: 0.82rem;
          font-weight: 500;
          color: var(--text-primary);
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--text-primary)',
          }}
        >
          <HackerNewsMark size={16} />
          <h3 style={{ fontSize: '0.9rem', fontWeight: 500, margin: 0 }}>
            Hacker News
          </h3>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 9px',
            borderRadius: '999px',
            fontSize: '0.72rem',
            fontWeight: 500,
            background: 'rgba(255, 102, 0, 0.1)',
            color: '#ea580c',
            border: '1px solid rgba(255, 102, 0, 0.24)',
            whiteSpace: 'nowrap',
          }}
        >
          {discussions.story_count === 1
            ? '1 thread'
            : `${discussions.story_count} threads`}
        </span>
      </div>

      {/* Discussion list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {visibleStories.map((story) => (
          <a
            key={story.object_id}
            href={story.hn_url}
            target="_blank"
            rel="noopener noreferrer"
            className="hn-story-row"
          >
            <span className="hn-story-title">{story.title}</span>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.74rem',
                color: 'var(--text-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    color: 'var(--text-secondary)',
                    fontWeight: 500,
                  }}
                >
                  <ArrowUp size={11} strokeWidth={2.5} style={{ color: '#ff6600' }} />
                  {formatCompactNumber(story.points)}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  <MessageSquare size={11} />
                  {formatCompactNumber(story.num_comments)}
                </span>
                <span>{formatRelativeDate(story.created_at)}</span>
              </div>
              <ExternalLink size={11} style={{ opacity: 0.65, flexShrink: 0 }} />
            </div>
          </a>
        ))}
      </div>

      {/* Footer link */}
      <a
        href={hnSearchUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary"
        style={{
          padding: '8px 14px',
          fontSize: '0.8rem',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          width: '100%',
          textDecoration: 'none',
        }}
      >
        <span>All HN Discussions</span>
        <ExternalLink size={12} style={{ opacity: 0.75, flexShrink: 0 }} />
      </a>
    </div>
  );
}
