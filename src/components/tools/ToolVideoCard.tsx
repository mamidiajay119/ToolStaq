'use client';

import { useState } from 'react';
import { Play, ExternalLink, Clock, Eye } from 'lucide-react';
import type { ToolVideo } from '@/types/youtube';
import { formatDuration, formatViewCount } from '@/lib/youtube';
import { formatRelativeDate } from '@/lib/github';

interface ToolVideoCardProps {
  video: ToolVideo;
  toolName: string;
}

export default function ToolVideoCard({ video, toolName }: ToolVideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  if (!video.video_id) return null;

  const thumbnail =
    video.thumbnail_url || `https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`;
  const durationLabel = formatDuration(video.duration_seconds);
  const viewsLabel = formatViewCount(video.view_count);
  const watchUrl = `https://www.youtube.com/watch?v=${video.video_id}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${video.video_id}?autoplay=1&rel=0&modestbranding=1`;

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
          Tutorial &amp; Walkthrough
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

      {/* 16:9 Lite Click-to-Play Facade / Iframe */}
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
            src={embedUrl}
            title={video.title || `${toolName} Tutorial`}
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
            aria-label={`Play video: ${video.title || `${toolName} tutorial`}`}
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
              alt={video.title || `${toolName} walkthrough thumbnail`}
              loading="lazy"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                filter: 'brightness(0.86)',
              }}
            />

            {/* Subtle dark scrim */}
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

            {/* Duration Pill */}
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

      {/* Video Metadata Footer */}
      <div
        style={{
          marginTop: '0.9rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        {video.title && (
          <p
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            {video.title}
          </p>
        )}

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
          {video.channel_title && <span>{video.channel_title}</span>}
          {viewsLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Eye size={12} /> {viewsLabel}
            </span>
          )}
          {video.published_at && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} /> {formatRelativeDate(video.published_at)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
