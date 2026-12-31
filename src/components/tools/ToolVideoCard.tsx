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
  embedded?: boolean;
}

function YouTubeMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round((size * 17) / 24)}
      viewBox="0 0 24 17"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M23.5 2.66a3.01 3.01 0 0 0-2.12-2.13C19.5 0 12 0 12 0S4.5 0 2.62.53A3.01 3.01 0 0 0 .5 2.66C0 4.55 0 8.5 0 8.5s0 3.95.5 5.84a3.01 3.01 0 0 0 2.12 2.13C4.5 17 12 17 12 17s7.5 0 9.38-.53a3.01 3.01 0 0 0 2.12-2.13C24 12.45 24 8.5 24 8.5s0-3.95-.5-5.84Z"
        fill="#FF0000"
      />
      <path d="M9.6 12.14 15.84 8.5 9.6 4.86v7.28Z" fill="#FFFFFF" />
    </svg>
  );
}

export default function ToolVideoCard({ video, toolName, embedded = false }: ToolVideoCardProps) {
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
      {/* Header — aligned with the player & 3-card container */}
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
          Tutorials &amp; Walkthroughs
        </p>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: '0.8rem',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-secondary)',
          }}
        >
          <YouTubeMark size={16} />
          <span>Watch on YouTube</span>
          <ExternalLink size={11} style={{ opacity: 0.7 }} />
        </a>
      </div>

      {/* 16:9 Featured Lite Click-to-Play Facade / Iframe (aligned with 3-card row width) */}
      <div style={{ width: '100%', maxWidth: embedded ? '740px' : '680px', minWidth: 0 }}>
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
                  filter: 'brightness(0.88)',
                }}
              />

              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.42) 100%)',
                }}
              />

              {/* Centered Play Button */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '52px',
                  height: '52px',
                  borderRadius: '999px',
                  background: 'rgba(15, 15, 15, 0.8)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  backdropFilter: 'blur(8px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 6px 22px rgba(0, 0, 0, 0.4)',
                }}
              >
                <Play size={21} fill="#ffffff" style={{ marginLeft: '2px' }} />
              </div>

              {durationLabel && (
                <span
                  style={{
                    position: 'absolute',
                    right: '10px',
                    bottom: '10px',
                    padding: '2px 7px',
                    borderRadius: '6px',
                    background: 'rgba(0, 0, 0, 0.8)',
                    color: '#ffffff',
                    fontSize: '0.72rem',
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
            marginTop: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <p
            style={{
              fontSize: '0.88rem',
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
              gap: '10px',
              flexWrap: 'wrap',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
            }}
          >
            {active.channel_title && <span>{active.channel_title}</span>}
            {viewsLabel && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Eye size={11} /> {viewsLabel}
              </span>
            )}
            {active.published_at && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={11} /> {formatRelativeDate(active.published_at)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Additional Videos Switcher (compact vertical cards with subtle selection state) */}
      {items.length > 1 && (
        <div
          style={{
            marginTop: '1.1rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))',
            gap: '16px',
            width: '100%',
            maxWidth: embedded ? '740px' : '680px',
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
                  flexDirection: 'column',
                  width: '100%',
                  minWidth: 0,
                  padding: 0,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: isSelected ? 'var(--bg-secondary)' : 'var(--bg-card)',
                  border: `1px solid ${isSelected ? 'rgba(113, 113, 122, 0.5)' : 'var(--border-subtle)'}`,
                  transition: 'border-color 150ms ease, background 150ms ease',
                }}
              >
                {/* Compact 16:9 Thumbnail */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    overflow: 'hidden',
                    background: '#0a0a0a',
                  }}
                >
                  <img
                    src={thumb}
                    alt={item.title}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      filter: isSelected ? 'brightness(0.95)' : 'brightness(0.86)',
                    }}
                  />
                  {isSelected && (
                    <span
                      style={{
                        position: 'absolute',
                        left: '6px',
                        top: '6px',
                        padding: '2px 6px',
                        borderRadius: '5px',
                        background: 'rgba(0, 0, 0, 0.75)',
                        color: '#ffffff',
                        fontSize: '0.62rem',
                        fontWeight: 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                      }}
                    >
                      <Play size={8} fill="#ffffff" /> Playing
                    </span>
                  )}
                  {dur && (
                    <span
                      style={{
                        position: 'absolute',
                        right: '6px',
                        bottom: '6px',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: 'rgba(0, 0, 0, 0.78)',
                        color: '#ffffff',
                        fontSize: '0.64rem',
                        fontWeight: 500,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {dur}
                    </span>
                  )}
                </div>

                {/* Title & Channel Metadata Below */}
                <div
                  style={{
                    padding: '8px 10px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px',
                    width: '100%',
                  }}
                >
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
                      fontSize: '0.68rem',
                      color: 'var(--text-muted)',
                      margin: 0,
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
