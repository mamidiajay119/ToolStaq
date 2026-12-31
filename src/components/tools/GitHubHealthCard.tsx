import {
  Star,
  GitFork,
  CircleDot,
  GitCommitHorizontal,
  Tag,
  Scale,
  ExternalLink,
} from 'lucide-react';
import type { GitHubRepoMetrics } from '@/types/github';
import {
  formatCompactNumber,
  formatRelativeDate,
  getActivityMeta,
} from '@/lib/github';

interface GitHubHealthCardProps {
  metrics: GitHubRepoMetrics;
}

function GitHubMark({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export default function GitHubHealthCard({ metrics }: GitHubHealthCardProps) {
  const activity = getActivityMeta(metrics.activity_status);

  return (
    <div>
      {/* Outside Section Header: Title + Activity Health Pill */}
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
          <GitHubMark size={16} />
          <h3 style={{ fontSize: '0.9rem', fontWeight: 500, margin: 0 }}>
            Open-Source Health
          </h3>
        </div>

        <span
          title={activity.description}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '2px 9px',
            borderRadius: '999px',
            fontSize: '0.72rem',
            fontWeight: 500,
            background: activity.badgeBg,
            color: activity.badgeColor,
            border: `1px solid ${activity.badgeBorder}`,
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: activity.dotColor,
            }}
          />
          {activity.label}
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
          gap: '1rem',
        }}
      >

      {/* 3-Column Core Stats: Stars / Forks / Open Issues */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
        }}
      >
        {[
          { icon: Star, label: 'Stars', value: formatCompactNumber(metrics.stars) },
          { icon: GitFork, label: 'Forks', value: formatCompactNumber(metrics.forks) },
          { icon: CircleDot, label: 'Issues', value: formatCompactNumber(metrics.open_issues) },
        ].map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '10px',
              padding: '10px 8px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '3px',
            }}
          >
            <Icon size={13} style={{ color: 'var(--text-muted)' }} />
            <span
              style={{
                fontSize: '0.95rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                lineHeight: 1.2,
              }}
            >
              {value}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Activity & Metadata Rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '0.82rem',
              color: 'var(--text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <GitCommitHorizontal size={13} style={{ opacity: 0.75 }} />
            Last Push
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
            {formatRelativeDate(metrics.pushed_at)}
            {typeof metrics.commits_90d === 'number'
              ? ` · ${formatCompactNumber(metrics.commits_90d)} (90d)`
              : ''}
          </span>
        </div>

        {metrics.latest_release_tag && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Tag size={13} style={{ opacity: 0.75 }} />
              Latest Release
            </span>
            {metrics.latest_release_url ? (
              <a
                href={metrics.latest_release_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                  maxWidth: '140px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {metrics.latest_release_tag}
              </a>
            ) : (
              <span
                style={{
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  color: 'var(--text-primary)',
                }}
              >
                {metrics.latest_release_tag}
              </span>
            )}
          </div>
        )}

        {metrics.license_spdx && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Scale size={13} style={{ opacity: 0.75 }} />
              License
            </span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
              {metrics.license_spdx}
            </span>
          </div>
        )}
      </div>

      {/* View on GitHub CTA */}
      <a
        href={metrics.repo_url}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary"
        style={{
          padding: '8px 14px',
          fontSize: '0.82rem',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          width: '100%',
          textDecoration: 'none',
        }}
      >
        <GitHubMark size={13} />
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {metrics.repo_full_name}
        </span>
        <ExternalLink size={12} style={{ opacity: 0.75, flexShrink: 0 }} />
      </a>
      </div>
    </div>
  );
}
