'use client';

import { useState } from 'react';
import { Play, ExternalLink, Clock, Eye } from 'lucide-react';
import type { ToolVideo } from '@/types/youtube';
import {
  formatDuration,
  formatViewCount,
  getAllToolVideoItems,
} from '@/lib/youtube';
import { formatRelativeDate } from '@/lib/github';

interface ToolVideoCardProps {
  video: ToolVideo;
  toolName: string;
}

export default function ToolVideoCard({ video, toolName }: ToolVideoCardProps) {
  const items = getAllToolVideoItems(video);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  if (items.length === 0) return null;

  const active = items[activeIndex] ?? items[0];
  const thumbnail =
    active.thumbnail_url || `https://i.ytimg.com/vi/${active.video_id}/hqdefault.jpg`;
  const durationLabel = formatDuration(active.duration_seconds);
  const viewsLabel = formatViewCount(active.view_count);
  const watchUrl = `https://www.youtube.com/watch?v=${active.video_id}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${active.video_id}?autoplay=1&rel=0&modestbranding=1`;

  return (
    <section
      style={{
        background: 'var(--bg-card)',
        border: 'var(--border-width, 1px) solid var(--border-subtle)',
        borderRadius: '16px',
        padding: '1.75rem 2rem',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <p
          style={{
            fontSize: '1.25rem',
            fontWeight: 400,
            color: 'var(--text-primary)',
            letterSpacing: '-0.03em',
            margin: 0,
          }}
        >
          Tutorials &amp; Walkthroughs
        </p>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          Watch on YouTube <ExternalLink size={12} />
        </a>
      </div>

      {/* 16:9 Featured Lite Click-to-Play Facade / Iframe */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: '12px',
          overflow: 'hidden',
          background: '#0a0a0a',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {isPlaying ? (
          <iframe
            key={active.video_id}
            src={embedUrl}
            title={active.title || `${toolName} Tutorial`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              border: 0,
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`Play video: ${active.title || `${toolName} tutorial`}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              padding: 0,
              border: 0,
              background: 'transparent',
              cursor: 'pointer',
              display: 'block',
            }}
          >
            <img
              src={thumbnail}
              alt={active.title || `${toolName} walkthrough thumbnail`}
              loading="lazy"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                filter: 'brightness(0.86)',
              }}
            />

            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.45) 100%)',
              }}
            />

            {/* Centered Play Button */}
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '64px',
                height: '64px',
                borderRadius: '999px',
                background: 'rgba(15, 15, 15, 0.82)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                backdropFilter: 'blur(8px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 8px 28px rgba(0, 0, 0, 0.45)',
              }}
            >
              <Play size={26} fill="#ffffff" style={{ marginLeft: '3px' }} />
            </div>

            {durationLabel && (
              <span
                style={{
                  position: 'absolute',
                  right: '12px',
                  bottom: '12px',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  background: 'rgba(0, 0, 0, 0.82)',
                  color: '#ffffff',
                  fontSize: '0.74rem',
                  fontWeight: 500,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {durationLabel}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Active Video Metadata */}
      <div
        style={{
          marginTop: '0.9rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        <p
          style={{
            fontSize: '0.92rem',
            fontWeight: 500,
            color: 'var(--text-primary)',
            margin: 0,
            lineHeight: 1.4,
          }}
        >
          {active.title}
        </p>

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
          {active.channel_title && <span>{active.channel_title}</span>}
          {viewsLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Eye size={12} /> {viewsLabel}
            </span>
          )}
          {active.published_at && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} /> {formatRelativeDate(active.published_at)}
            </span>
          )}
        </div>
      </div>

      {/* Additional Videos Switcher (when 2–3 videos are available) */}
      {items.length > 1 && (
        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1.15rem',
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '10px',
          }}
        >
          {items.map((item, idx) => {
            const isSelected = idx === activeIndex;
            const thumb =
              item.thumbnail_url || `https://i.ytimg.com/vi/${item.video_id}/hqdefault.jpg`;
            const dur = formatDuration(item.duration_seconds);
            const views = formatViewCount(item.view_count);

            return (
              <button
                key={item.video_id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setIsPlaying(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '8px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: isSelected ? 'var(--bg-secondary)' : 'transparent',
                  border: `1px solid ${isSelected ? 'var(--text-primary)' : 'var(--border-subtle)'}`,
                  transition: 'border-color 150ms ease, background 150ms ease',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '84px',
                    aspectRatio: '16 / 9',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    flexShrink: 0,
                    background: '#0a0a0a',
                  }}
                >
                  <img
                    src={thumb}
                    alt={item.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  {dur && (
                    <span
                      style={{
                        position: 'absolute',
                        right: '3px',
                        bottom: '3px',
                        padding: '1px 4px',
                        borderRadius: '4px',
                        background: 'rgba(0,0,0,0.82)',
                        color: '#fff',
                        fontSize: '0.62rem',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {dur}
                    </span>
                  )}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                      margin: 0,
                      lineHeight: 1.35,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {item.title}
                  </p>
                  <p
                    style={{
                      fontSize: '0.7rem',
                      color: 'var(--text-muted)',
                      margin: '3px 0 0 0',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.channel_title}
                    {views ? ` · ${views}` : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
