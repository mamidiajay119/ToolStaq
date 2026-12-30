'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, X, ChevronRight, Globe, MapPin, Cpu, ArrowUpRight, Sparkles } from 'lucide-react';
import type { Provider } from '@/lib/providers';
import ToolLogo from '@/components/tools/ToolLogo';

interface ProvidersClientProps {
  providers: Provider[];
  toolCounts: Record<string, number>;
}

const CATEGORY_TABS = [
  { label: 'All', value: 'all' },
  { label: 'Frontier Labs', value: 'frontier' },
  { label: 'Open-Weight', value: 'open-weight' },
  { label: 'Infrastructure', value: 'infrastructure' },
  { label: 'Specialized', value: 'specialized' },
];

export default function ProvidersClient({ providers, toolCounts }: ProvidersClientProps) {
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState('all');

  // 4 static Featured / sponsor-ready provider slots
  const featuredProviders = useMemo(() => providers.slice(0, 4), [providers]);

  const filtered = useMemo(() => {
    return providers.filter((p) => {
      // 1. Type filter
      if (activeType !== 'all' && p.provider_type !== activeType) return false;

      // 2. Search query
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.headquarters.toLowerCase().includes(q)
      );
    });
  }, [providers, activeType, search]);

  return (
    <>
      <style>{`
        .providers-hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2.25rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .providers-hero-grid {
            grid-template-columns: 1.1fr 0.9fr;
          }
        }

        .featured-slots-wrap {
          width: 100%;
          max-width: 460px;
          margin: 0 auto;
        }

        .featured-slots-label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          letter-spacing: 0.02em;
          margin-bottom: 10px;
        }

        .featured-slots-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        @media (max-width: 440px) {
          .featured-slots-grid {
            grid-template-columns: 1fr;
          }
        }

        .featured-slot-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          text-decoration: none;
          color: var(--text-primary);
          transition: border-color 150ms ease, background 150ms ease, transform 150ms ease;
        }

        .featured-slot-card:hover {
          border-color: var(--accent-primary);
          background: var(--bg-card);
          transform: translateY(-1px);
        }

        .featured-slot-card:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }

        [data-theme='dark'] .featured-slot-card {
          background: rgba(255, 255, 255, 0.035);
          border-color: rgba(255, 255, 255, 0.12);
        }

        [data-theme='dark'] .featured-slot-card:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.35);
        }

        .provider-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 36px;
          padding: 6px 14px;
          border-radius: 99px;
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
          transition: all 180ms ease;
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.09);
          box-shadow: 0 1.5px 4px rgba(0, 0, 0, 0.03);
          color: #3f3f46;
          user-select: none;
        }
        @media (pointer: coarse) {
          .provider-pill {
            min-height: 44px;
          }
        }

        .provider-pill:hover {
          border-color: rgba(0, 0, 0, 0.2);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
          color: #09090b;
        }

        .provider-pill.active {
          background: #0f172a;
          border-color: #0f172a;
          color: #ffffff;
          font-weight: 600;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.18);
        }

        [data-theme='dark'] .provider-pill {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #a1a1aa;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
        }

        [data-theme='dark'] .provider-pill:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }

        [data-theme='dark'] .provider-pill.active {
          background: #ffffff;
          border-color: #ffffff;
          color: #09090b;
          box-shadow: 0 4px 16px rgba(255, 255, 255, 0.2);
        }

        .providers-grid {
          display: grid;
          grid-template-columns: repeat(1, 1fr);
          gap: 16px;
          margin-bottom: 3.5rem;
        }
        @media (min-width: 640px) {
          .providers-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (min-width: 1024px) {
          .providers-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        .provider-card {
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 20px;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 14px;
          text-decoration: none;
          transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
        }
        .provider-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-3px);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
        }

        .provider-search-bar {
          width: 100%;
          padding: 12px 16px 12px 42px;
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 0.925rem;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .provider-search-bar:focus {
          outline: none;
          border-color: rgba(15, 23, 42, 0.38);
        }
        [data-theme='dark'] .provider-search-bar:focus {
          border-color: #52525B;
        }
      `}</style>

      <div className="container-xl" style={{ paddingTop: '1.25rem' }}>
        {/* Hero Section Banner */}
        <div className="page-hero-card">
          <div className="providers-hero-grid">
            {/* Left Column: 2-Row Headline, Subtitle, CTAs, Search */}
            <div>
              <h1 style={{ fontSize: '2.4rem', fontWeight: 500, letterSpacing: '-0.035em', margin: '0 0 0.75rem 0', color: 'var(--text-primary)', lineHeight: 1.15 }}>
                Frontier AI Model Providers
                <br />
                & Research Labs
              </h1>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 1.5rem 0', maxWidth: '520px' }}>
                Discover the foundation labs, infrastructure engines, and open-weight research providers powering modern artificial intelligence applications.
              </p>

              {/* CTAs */}
              <div className="banner-cta-group" style={{ marginBottom: '1.75rem' }}>
                <button
                  onClick={() => {
                    const el = document.getElementById('providers-grid-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-primary banner-cta-btn"
                  style={{ padding: '9px 18px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', minWidth: '175px' }}
                >
                  Explore providers <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </button>
                <Link
                  href="/submit"
                  className="btn-secondary btn-sheen banner-cta-btn"
                  style={{ padding: '9px 18px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', minWidth: '175px' }}
                >
                  Submit tool <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </Link>
              </div>

              {/* Search Box */}
              <div style={{ position: 'relative', maxWidth: '480px', width: '100%' }}>
                <Search size={17} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search AI providers"
                  placeholder="Search providers (e.g. OpenAI, Anthropic, DeepSeek)..."
                  className="provider-search-bar"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Static Sponsor-Ready Featured Providers 2x2 Grid */}
            <div className="featured-slots-wrap">
              <div className="featured-slots-label">
                <span>Featured</span>
              </div>
              <div className="featured-slots-grid">
                {featuredProviders.map((p) => {
                  const typeLabel = p.provider_type
                    .replace('-', ' ')
                    .replace(/\b\w/g, (l) => l.toUpperCase());

                  return (
                    <Link
                      key={p.slug}
                      href={`/providers/${p.slug}`}
                      className="featured-slot-card"
                    >
                      <ToolLogo
                        url={p.website_url}
                        icon=""
                        favicon_url={p.logo_url}
                        size={38}
                        borderRadius={10}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: 1.3,
                        }}>
                          {p.name}
                        </div>
                        <div style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-secondary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: 1.3,
                        }}>
                          {typeLabel}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid Section Anchor */}
        <div id="providers-grid-section" style={{ scrollMarginTop: '100px' }}>
          {/* Category Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveType(tab.value)}
                  className={`provider-pill${activeType === tab.value ? ' active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Showing {filtered.length} of {providers.length} providers
            </span>
          </div>

          {/* Providers Grid */}
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-subtle)', marginBottom: '5rem' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔍</div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No providers found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Try adjusting your search terms or filter selection.</p>
            </div>
          ) : (
            <div className="providers-grid">
              {filtered.map((p) => {
                const toolsCount = toolCounts[p.slug] || 0;
                return (
                  <Link key={p.slug} href={`/providers/${p.slug}`} className="provider-card">
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <ToolLogo
                          url={p.website_url}
                          icon="✨"
                          favicon_url={p.logo_url}
                          size={44}
                          borderRadius={12}
                        />
                        <div>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0, lineHeight: 1.2 }}>
                            {p.name}
                          </h3>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                            {p.provider_type.replace('-', ' ')}
                          </span>
                        </div>
                      </div>
                      <span className="monochrome-pill-badge-sm">
                        {toolsCount} {toolsCount === 1 ? 'Tool' : 'Tools'}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {p.description}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} /> {p.headquarters.split(',')[0]}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-primary)', fontWeight: 500 }}>
                        View Models <ChevronRight size={14} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
