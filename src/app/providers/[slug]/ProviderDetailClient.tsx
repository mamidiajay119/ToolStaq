'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Globe, MapPin, ExternalLink, Cpu, Sparkles, ChevronRight, Layers, Star, GitFork, CircleDot, Tag } from 'lucide-react';
import type { Provider } from '@/lib/providers';
import type { OpenRouterModel } from '@/lib/openrouter';
import type { Tool } from '@/types/tool';
import type { GitHubRepoMetrics } from '@/types/github';
import { formatCompactNumber, formatRelativeDate, getActivityMeta } from '@/lib/github';
import ToolCard from '@/components/tools/ToolCard';

interface ProviderDetailClientProps {
  provider: Provider;
  liveModels: OpenRouterModel[];
  tools: Tool[];
  githubMetrics?: GitHubRepoMetrics | null;
}

export default function ProviderDetailClient({ provider, liveModels, tools, githubMetrics }: ProviderDetailClientProps) {
  const [visibleModelsCount, setVisibleModelsCount] = useState(8);
  const [visibleToolsCount, setVisibleToolsCount] = useState(8);

  const paginatedModels = useMemo(() => liveModels.slice(0, visibleModelsCount), [liveModels, visibleModelsCount]);
  const paginatedTools = useMemo(() => tools.slice(0, visibleToolsCount), [tools, visibleToolsCount]);

  return (
    <>
      <style>{`
        .provider-breadcrumb {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-bottom: 2rem;
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
        }
        .provider-breadcrumb a {
          color: var(--text-secondary);
          text-decoration: none;
          transition: color 150ms ease;
        }
        .provider-breadcrumb a:hover {
          color: var(--accent-primary);
        }

        .provider-detail-hero {
          position: relative;
          padding: 0.25rem 0 2.25rem;
          border-bottom: 1px solid var(--border-subtle);
          margin-bottom: 3rem;
        }
        .provider-hero-header-row {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 8px;
        }
        @media (max-width: 640px) {
          .provider-detail-hero { padding: 0.25rem 0 1.75rem; margin-bottom: 2.25rem; }
        }

        .tool-category-pill {
          display: inline-flex;
          align-items: center;
          padding: 3px 12px;
          border-radius: 99px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--text-primary);
        }

        .models-spec-grid {
          display: grid;
          grid-template-columns: repeat(1, 1fr);
          gap: 14px;
        }
        @media (min-width: 768px) {
          .models-spec-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .model-spec-card {
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 16px;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
        }
        .model-spec-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
          box-shadow: var(--shadow-hover);
        }

        .tools-grid {
          display: grid;
          grid-template-columns: repeat(1, 1fr);
          gap: 16px;
          margin-bottom: 2rem;
        }
        @media (min-width: 640px) {
          .tools-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (min-width: 1024px) {
          .tools-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
      `}</style>

      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '4rem' }}>
        {/* Breadcrumb */}
        <nav className="provider-breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/providers">Providers</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{provider.name}</span>
        </nav>

        {/* Canvas-First Hero */}
        <div className="provider-detail-hero">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem', flexWrap: 'wrap' }}>
            {/* Logo */}
            <img
              src={provider.logo_url}
              alt={provider.name}
              width={68}
              height={68}
              style={{ borderRadius: '16px', objectFit: 'cover', border: '1px solid var(--border-subtle)', flexShrink: 0 }}
            />

            <div style={{ flex: 1, minWidth: 'min(100%, 260px)' }}>
              {/* Title + Provider Type Badge */}
              <div className="provider-hero-header-row">
                <h1 style={{ fontSize: '1.9rem', fontWeight: 500, letterSpacing: '-0.035em', margin: 0, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                  {provider.name}
                </h1>
                <span className="monochrome-pill-badge">
                  <span>{provider.provider_type.replace('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</span>
                </span>
              </div>

              {/* Subtitle / Description directly below title */}
              <p style={{ fontSize: '0.95rem', fontWeight: 400, color: 'var(--text-secondary)', margin: '0 0 1.15rem 0', lineHeight: 1.6, maxWidth: '820px' }}>
                {provider.description}
              </p>

              {/* HQ location & optional GitHub repo health pills */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '1.35rem' }}>
                <span className="tool-category-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={12} /> {provider.headquarters}
                </span>
                {githubMetrics && (() => {
                  const activity = getActivityMeta(githubMetrics.activity_status);
                  return (
                    <>
                      <span
                        title={activity.description}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '3px 10px',
                          borderRadius: '99px',
                          fontSize: '0.72rem',
                          fontWeight: 500,
                          background: activity.badgeBg,
                          color: activity.badgeColor,
                          border: `1px solid ${activity.badgeBorder}`,
                        }}
                      >
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: activity.dotColor }} />
                        {activity.label} · Updated {formatRelativeDate(githubMetrics.pushed_at)}
                      </span>
                      <span className="tool-category-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Star size={12} /> {formatCompactNumber(githubMetrics.stars)}
                      </span>
                      <span className="tool-category-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <GitFork size={12} /> {formatCompactNumber(githubMetrics.forks)}
                      </span>
                      <span className="tool-category-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CircleDot size={12} /> {formatCompactNumber(githubMetrics.open_issues)} open
                      </span>
                      {githubMetrics.latest_release_tag && (
                        <span className="tool-category-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'monospace' }}>
                          <Tag size={11} /> {githubMetrics.latest_release_tag}
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Action Buttons Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <a
                  href={provider.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{
                    padding: '8px 18px',
                    height: '38px',
                    borderRadius: '10px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    textDecoration: 'none',
                  }}
                >
                  Visit {provider.name} <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                </a>
                {githubMetrics && (
                  <a
                    href={githubMetrics.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{
                      padding: '8px 16px',
                      height: '38px',
                      borderRadius: '10px',
                      fontSize: '0.85rem',
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      textDecoration: 'none',
                    }}
                  >
                    GitHub ({githubMetrics.repo_full_name}) <ExternalLink size={13} style={{ opacity: 0.8 }} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Live Models Auto-Synced from OpenRouter */}
        <section style={{ marginBottom: '3.5rem' }}>
          <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.025em' }}>
              Active Model Families
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {liveModels.length}
            </span>
          </div>

          {liveModels.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No active OpenRouter endpoint models currently listed for this provider.
            </div>
          ) : (
            <>
              <div className="models-spec-grid">
                {paginatedModels.map((m) => {
                  const cleanName = (m.name || m.id.split('/')[1] || '').replace(/^[^:]+:\s*/, '').trim();
                  const promptPrice = m.pricing?.prompt ? (parseFloat(m.pricing.prompt) * 1000000) : 0;
                  const completionPrice = m.pricing?.completion ? (parseFloat(m.pricing.completion) * 1000000) : 0;
                  const isFree = promptPrice === 0 && completionPrice === 0;

                  // Humanize modality string
                  let modalityLabel = m.architecture?.modality || '';
                  if (modalityLabel.includes('image') || modalityLabel.includes('multimodal')) {
                    modalityLabel = 'Multimodal / Vision';
                  } else if (modalityLabel.includes('audio')) {
                    modalityLabel = 'Audio / Speech';
                  } else if (modalityLabel) {
                    modalityLabel = 'Text Model';
                  }

                  return (
                    <div key={m.id} className="model-spec-card">
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h3 style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 2px 0', lineHeight: 1.3 }}>
                            {cleanName}
                          </h3>
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                            {m.id}
                          </span>
                        </div>

                        {modalityLabel && (
                          <span className="monochrome-pill-badge-sm" style={{ fontSize: '0.75rem', flexShrink: 0 }}>
                            {modalityLabel}
                          </span>
                        )}
                      </div>

                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        paddingTop: '10px',
                        marginTop: 'auto',
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        flexWrap: 'wrap'
                      }}>
                        {m.context_length && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Cpu size={13} style={{ opacity: 0.7 }} />
                            {(m.context_length / 1000).toFixed(0)}k context
                          </span>
                        )}

                        <span style={{ marginLeft: 'auto', fontWeight: 600, color: isFree ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                          {isFree ? 'Free / Open' : `$${promptPrice < 0.01 ? promptPrice.toFixed(4) : promptPrice.toFixed(2)} / 1M in`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {liveModels.length > visibleModelsCount && (
                <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
                  <button
                    onClick={() => setVisibleModelsCount((prev) => prev + 8)}
                    className="btn-secondary"
                    style={{ padding: '10px 28px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                  >
                    Load more <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Section 2: Ecosystem Tools */}
        <section style={{ marginTop: '3.5rem' }}>
          <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.025em' }}>
              Tools Powered by or Integrated with {provider.name}
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {tools.length}
            </span>
          </div>

        {tools.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 2rem', background: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-subtle)', marginBottom: '3.5rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: 'var(--text-secondary)' }}>
              <Cpu size={22} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>No linked tools yet</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Tools built on this provider will appear here as they are indexed.</p>
          </div>
        ) : (
          <>
            <div className="tools-grid">
              {paginatedTools.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>

            {tools.length > visibleToolsCount && (
              <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
                <button
                  onClick={() => setVisibleToolsCount((prev) => prev + 8)}
                  className="btn-secondary"
                  style={{ padding: '10px 28px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                >
                  Load more <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                </button>
              </div>
            )}
          </>
        )}
        </section>
      </div>
    </>
  );
}
