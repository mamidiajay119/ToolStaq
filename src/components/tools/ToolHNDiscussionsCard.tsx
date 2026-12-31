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
    <div>
      <style>{`
        .hn-story-row {
          display: flex;
          flex-direction: column;
          gap: 5px;
          padding: 10px 6px;
          margin: 0 -6px;
          border-radius: 8px;
          text-decoration: none;
          transition: background 150ms ease;
        }
        .hn-story-row:hover {
          background: var(--bg-secondary);
        }
        .hn-story-row:hover .hn-story-title {
          color: var(--text-primary);
        }
        .hn-story-title {
          font-size: 0.83rem;
          font-weight: 500;
          color: var(--text-primary);
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .hn-all-link {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding-top: 10px;
          border-top: 1px solid var(--border-subtle);
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-secondary);
          text-decoration: none;
          transition: color 150ms ease;
        }
        .hn-all-link:hover {
          color: var(--text-primary);
        }
      `}</style>

      {/* Outside Section Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          marginBottom: '0.75rem',
          padding: '0 2px',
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
            fontSize: '0.73rem',
            fontWeight: 500,
            color: 'var(--text-muted)',
            whiteSpace: 'nowrap',
          }}
        >
          {discussions.story_count === 1
            ? '1 thread'
            : `${discussions.story_count} threads`}
        </span>
      </div>

      {/* Card Body */}
      <div
        className="glass-card"
        style={{
          padding: '0.75rem 1.25rem 1rem',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        {/* Discussion list — flat rows separated by hairlines */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {visibleStories.map((story, idx) => (
            <div
              key={story.object_id}
              style={{
                borderTop: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
              }}
            >
              <a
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
            </div>
          ))}
        </div>

        {/* Footer link */}
        <a
          href={hnSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hn-all-link"
        >
          <span>All HN Discussions</span>
          <ExternalLink size={12} style={{ opacity: 0.75, flexShrink: 0 }} />
        </a>
      </div>
    </div>
  );
}
