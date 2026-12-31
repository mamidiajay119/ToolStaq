'use client';

import { useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  MessageSquare,
  ExternalLink,
  Search,
  X,
  Flame,
  Clock,
  Sparkles,
  Newspaper,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import type {
  HNFeedResult,
  HNFeedSort,
  HNFeedWindow,
  HNTopicConfig,
  HNTopicId,
} from '@/lib/hn-feed';

interface DiscussionsClientProps {
  initialFeed: HNFeedResult;
  topics: HNTopicConfig[];
}

const TIME_WINDOWS: Array<{ id: HNFeedWindow; label: string }> = [
  { id: '24h', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: 'all', label: 'All time' },
];

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

function formatTimeAgo(iso: string): string {
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

export default function DiscussionsClient({ initialFeed, topics }: DiscussionsClientProps) {
  const [feed, setFeed] = useState<HNFeedResult>(initialFeed);
  const [topic, setTopic] = useState<HNTopicId>(initialFeed.topic);
  const [sort, setSort] = useState<HNFeedSort>(initialFeed.sort);
  const [windowVal, setWindowVal] = useState<HNFeedWindow>(initialFeed.window);
  const [searchInput, setSearchInput] = useState(initialFeed.query);
  const [activeQuery, setActiveQuery] = useState(initialFeed.query);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadFeed = useCallback(
    async (next: {
      topic: HNTopicId;
      sort: HNFeedSort;
      window: HNFeedWindow;
      q: string;
    }) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);

      try {
        const qs = new URLSearchParams({
          topic: next.topic,
          sort: next.sort,
          window: next.window,
        });
        if (next.q.trim()) qs.set('q', next.q.trim());

        const res = await fetch(`/api/hn-feed?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Failed to load discussions (${res.status})`);
        const data = (await res.json()) as HNFeedResult;
        setFeed(data);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setErrorMsg('Could not refresh discussions right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleTopicChange = (nextTopic: HNTopicId) => {
    setTopic(nextTopic);
    setSearchInput('');
    setActiveQuery('');
    loadFeed({ topic: nextTopic, sort, window: windowVal, q: '' });
  };

  const handleSortChange = (nextSort: HNFeedSort) => {
    const nextWindow: HNFeedWindow =
      nextSort === 'latest' ? '30d' : windowVal === 'all' ? '7d' : windowVal;
    setSort(nextSort);
    setWindowVal(nextWindow);
    loadFeed({ topic, sort: nextSort, window: nextWindow, q: activeQuery });
  };

  const handleWindowChange = (nextWindow: HNFeedWindow) => {
    setWindowVal(nextWindow);
    loadFeed({ topic, sort, window: nextWindow, q: activeQuery });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setActiveQuery(cleaned);
    loadFeed({ topic, sort, window: windowVal, q: cleaned });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveQuery('');
    loadFeed({ topic, sort, window: windowVal, q: '' });
  };

  const activeTopicCfg = topics.find((t) => t.id === topic) ?? topics[0];

  return (
    <div className="container-xl" style={{ paddingTop: '2rem', paddingBottom: '4.5rem' }}>
      <style>{`
        .hn-topic-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 999px;
          font-size: 0.82rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          cursor: pointer;
          transition: all 150ms ease;
          white-space: nowrap;
        }
        .hn-topic-chip:hover {
          color: var(--text-primary);
          border-color: var(--border-accent);
        }
        .hn-topic-chip.active {
          color: var(--bg-primary);
          background: var(--accent-primary);
          border-color: var(--accent-primary);
        }
        .hn-seg-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 13px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: transparent;
          border: none;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .hn-seg-btn.active {
          color: var(--text-primary);
          background: var(--bg-card);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
        }
        .hn-win-btn {
          padding: 5px 10px;
          border-radius: 7px;
          font-size: 0.78rem;
          font-weight: 500;
          color: var(--text-muted);
          background: transparent;
          border: 1px solid transparent;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .hn-win-btn:hover {
          color: var(--text-primary);
        }
        .hn-win-btn.active {
          color: var(--text-primary);
          background: var(--bg-secondary);
          border-color: var(--border-subtle);
        }
        .hn-feed-row {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 1.05rem 0.75rem;
          margin: 0 -0.75rem;
          border-radius: 10px;
          transition: background 150ms ease;
        }
        .hn-feed-row:hover {
          background: var(--bg-secondary);
        }
        .hn-feed-item {
          position: relative;
        }
        .hn-score-link {
          min-width: 48px;
          padding: 4px 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          text-decoration: none;
          flex-shrink: 0;
          color: var(--text-secondary);
          font-variant-numeric: tabular-nums;
          transition: color 150ms ease;
        }
        .hn-score-link:hover {
          color: var(--text-primary);
        }
        .hn-feed-title {
          font-size: 0.98rem;
          font-weight: 500;
          color: var(--text-primary);
          line-height: 1.45;
          text-decoration: none;
        }
        .hn-feed-title:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .hn-tool-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 0.74rem;
          font-weight: 500;
          color: var(--text-primary);
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          text-decoration: none;
          transition: all 150ms ease;
        }
        .hn-tool-badge:hover {
          border-color: var(--text-primary);
        }
        .hn-controls-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        @media (max-width: 640px) {
          .hn-feed-row {
            gap: 10px;
            padding: 0.95rem 0.5rem;
            margin: 0 -0.5rem;
          }
          .hn-search-form {
            width: 100%;
          }
        }
      `}</style>

      {/* ── Header ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '1.25rem',
          flexWrap: 'wrap',
          marginBottom: '1.75rem',
        }}
      >
        <div style={{ maxWidth: '680px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.65rem' }}>
            <span
              aria-hidden="true"
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                background: '#ff6600',
                color: '#ffffff',
                fontSize: '0.85rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}
            >
              Y
            </span>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-muted)',
              }}
            >
              Hacker News Pulse
            </span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)',
              fontWeight: 500,
              letterSpacing: '-0.035em',
              color: 'var(--text-primary)',
              margin: '0 0 0.5rem',
              lineHeight: 1.15,
            }}
          >
            AI Developer Discussions
          </h1>
          <p
            style={{
              fontSize: '0.95rem',
              color: 'var(--text-secondary)',
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            {activeQuery
              ? `Showing Hacker News threads matching "${activeQuery}".`
              : activeTopicCfg.description}
          </p>
        </div>

        <Link
          href="/news"
          className="btn-secondary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '9px 15px',
            borderRadius: '10px',
            fontSize: '0.84rem',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <Newspaper size={15} />
          <span>AI News Feed</span>
          <ChevronRight size={14} style={{ opacity: 0.75 }} />
        </Link>
      </div>

      {/* ── Filter Bar (Canvas-first) ── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '0.25rem',
        }}
      >
        {/* Topic Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {topics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTopicChange(t.id)}
              className={`hn-topic-chip${topic === t.id && !activeQuery ? ' active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Sort + Time Window + Search */}
        <div className="hn-controls-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {/* Top / Latest */}
            <div
              style={{
                display: 'inline-flex',
                padding: '3px',
                borderRadius: '10px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => handleSortChange('top')}
                className={`hn-seg-btn${sort === 'top' ? ' active' : ''}`}
              >
                <Flame size={13} />
                Top
              </button>
              <button
                type="button"
                onClick={() => handleSortChange('latest')}
                className={`hn-seg-btn${sort === 'latest' ? ' active' : ''}`}
              >
                <Clock size={13} />
                Latest
              </button>
            </div>

            {/* Time Window (for Top) */}
            {sort === 'top' && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {TIME_WINDOWS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleWindowChange(w.id)}
                    className={`hn-win-btn${windowVal === w.id ? ' active' : ''}`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Keyword Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hn-search-form"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '10px',
              padding: '5px 10px',
              minWidth: '240px',
            }}
          >
            <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search keyword or tool..."
              aria-label="Search Hacker News discussions"
              maxLength={80}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '0.84rem',
                width: '100%',
              }}
            />
            {(searchInput || activeQuery) && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'inline-flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </form>
        </div>
      </div>

      {/* ── Status / Error Banner ── */}
      {errorMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(220, 38, 38, 0.1)',
            border: '1px solid rgba(220, 38, 38, 0.25)',
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => loadFeed({ topic, sort, window: windowVal, q: activeQuery })}
            className="btn-secondary"
            style={{
              padding: '5px 10px',
              fontSize: '0.78rem',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* ── Discussions List ── */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '0.5rem' }}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              style={{
                height: '72px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                opacity: 0.45,
              }}
            >
              <div style={{ width: '40px', height: '32px', borderRadius: '6px', background: 'var(--bg-secondary)' }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ width: '65%', height: '14px', borderRadius: '4px', background: 'var(--bg-secondary)' }} />
                <div style={{ width: '35%', height: '11px', borderRadius: '4px', background: 'var(--bg-secondary)' }} />
              </div>
            </div>
          ))}
        </div>
      ) : feed.stories.length === 0 ? (
        <div
          style={{
            padding: '3.5rem 1.5rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
            No Hacker News discussions found for this filter
          </p>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0 }}>
            Try a wider time window (e.g. 30d or All time) or a different keyword.
          </p>
          <button
            type="button"
            onClick={() => {
              setTopic('all-ai');
              setSort('top');
              setWindowVal('7d');
              setSearchInput('');
              setActiveQuery('');
              loadFeed({ topic: 'all-ai', sort: 'top', window: '7d', q: '' });
            }}
            className="btn-secondary"
            style={{ marginTop: '6px', padding: '8px 16px', borderRadius: '10px', fontSize: '0.84rem' }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '0.5rem' }}>
          {feed.stories.map((story) => {
            const primaryHref = story.story_url || story.hn_url;
            return (
              <div key={story.object_id} className="hn-feed-item">
                <article className="hn-feed-row">
                  {/* Unboxed score column */}
                  <a
                    href={story.hn_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View on Hacker News"
                    className="hn-score-link"
                  >
                    <ArrowUp size={13} strokeWidth={2.5} />
                    <span
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        lineHeight: 1.1,
                      }}
                    >
                      {formatCompact(story.points)}
                    </span>
                  </a>

                  {/* Content column */}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                      {story.is_show_hn && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                            letterSpacing: '0.02em',
                            flexShrink: 0,
                          }}
                        >
                          Show HN
                        </span>
                      )}
                      <a
                        href={primaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hn-feed-title"
                      >
                        {story.title}
                      </a>
                      {story.domain && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          ({story.domain})
                        </span>
                      )}
                    </div>

                    {/* Metadata & ToolStaq cross-link */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          flexWrap: 'wrap',
                          fontSize: '0.78rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <a
                          href={story.hn_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            color: 'var(--text-secondary)',
                            textDecoration: 'none',
                            fontWeight: 500,
                          }}
                        >
                          <MessageSquare size={12} />
                          {formatCompact(story.num_comments)}{' '}
                          {story.num_comments === 1 ? 'comment' : 'comments'}
                          <ExternalLink size={11} style={{ opacity: 0.65 }} />
                        </a>
                        <span>{formatTimeAgo(story.created_at)}</span>
                        {story.author && <span>by {story.author}</span>}
                      </div>

                      {story.matched_tool && (
                        <Link
                          href={`/tools/${story.matched_tool.slug}`}
                          className="hn-tool-badge"
                        >
                          <Sparkles size={11} style={{ color: 'var(--text-secondary)' }} />
                          <span>{story.matched_tool.name} on ToolStaq</span>
                          <ChevronRight size={12} style={{ opacity: 0.7 }} />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
