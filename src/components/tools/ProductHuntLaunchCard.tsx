import { ArrowUp, MessageSquare, Star, Calendar, ExternalLink } from 'lucide-react';
import type { ProductHuntLaunch } from '@/types/producthunt';
import { formatCompactNumber, formatRelativeDate } from '@/lib/github';

interface ProductHuntLaunchCardProps {
  launch: ProductHuntLaunch;
  toolName: string;
}

function ProductHuntMark({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '999px',
        background: '#da552f',
        color: '#ffffff',
        fontSize: `${Math.round(size * 0.65)}px`,
        fontWeight: 700,
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      P
    </span>
  );
}

export default function ProductHuntLaunchCard({ launch, toolName }: ProductHuntLaunchCardProps) {
  const showLaunchTitle =
    launch.name.trim().toLowerCase() !== toolName.trim().toLowerCase();

  return (
    <div>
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
          <ProductHuntMark size={16} />
          <h3 style={{ fontSize: '0.9rem', fontWeight: 500, margin: 0 }}>
            Product Hunt
          </h3>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '2px 9px',
            borderRadius: '999px',
            fontSize: '0.74rem',
            fontWeight: 600,
            background: 'rgba(218, 85, 47, 0.12)',
            color: '#da552f',
            border: '1px solid rgba(218, 85, 47, 0.28)',
            whiteSpace: 'nowrap',
          }}
        >
          <ArrowUp size={11} strokeWidth={2.75} />
          {formatCompactNumber(launch.votes_count)}
        </span>
      </div>

      {/* Card Body */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem 1.35rem',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >

      {/* Launch title (only when distinct from tool name, e.g. sub-feature/model launch) + Tagline */}
      {(showLaunchTitle || launch.tagline) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {showLaunchTitle && (
            <p
              style={{
                fontSize: '0.84rem',
                fontWeight: 500,
                color: 'var(--text-primary)',
                lineHeight: 1.35,
                margin: 0,
              }}
            >
              {launch.name}
            </p>
          )}
          {launch.tagline && (
            <p
              style={{
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
                margin: 0,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {launch.tagline}
            </p>
          )}
        </div>
      )}

      {/* Metadata Pills */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.76rem',
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Calendar size={11} />
          Launched {formatRelativeDate(launch.launched_at)}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <MessageSquare size={11} />
          {formatCompactNumber(launch.comments_count)}
        </span>
        {typeof launch.reviews_rating === 'number' && launch.reviews_rating > 0 && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              color: 'var(--text-secondary)',
            }}
          >
            <Star size={11} style={{ color: '#f59e0b', fill: '#f59e0b' }} />
            {launch.reviews_rating.toFixed(1)}
          </span>
        )}
      </div>

      {/* View on Product Hunt CTA */}
      <a
        href={launch.ph_url}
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
        <span>View Launch</span>
        <ExternalLink size={12} style={{ opacity: 0.75, flexShrink: 0 }} />
      </a>
      </div>
    </div>
  );
}
