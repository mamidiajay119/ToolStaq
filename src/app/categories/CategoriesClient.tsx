'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, X, ChevronRight } from 'lucide-react';
import { slugifyCategory } from '@/lib/tools';
import { CATEGORY_SHORT_DESCRIPTIONS } from '@/lib/category-content';
import CategoryIcon from '@/components/ui/CategoryIcon';

interface CategoriesClientProps {
  categories: string[];
  counts: Record<string, number>;
}

const PER_PAGE = 24;

export default function CategoriesClient({ categories, counts }: CategoriesClientProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const topCategories = useMemo(() => {
    return [...categories]
      .sort((a, b) => (counts[b] || 0) - (counts[a] || 0))
      .slice(0, 4);
  }, [categories, counts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return categories;
    return categories.filter(cat => 
      cat.toLowerCase().includes(q) || 
      (CATEGORY_SHORT_DESCRIPTIONS[cat] && CATEGORY_SHORT_DESCRIPTIONS[cat].toLowerCase().includes(q))
    );
  }, [search, categories]);

  const paginated = useMemo(() => {
    return filtered.slice(0, page * PER_PAGE);
  }, [filtered, page]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  return (
    <>
      <style>{`
        .categories-hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2.25rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .categories-hero-grid {
            grid-template-columns: 1.1fr 0.9fr;
          }
        }

        .categories-hero-heading {
          font-size: 2.4rem;
          font-weight: 500;
          line-height: 1.15;
          letter-spacing: -0.035em;
          color: var(--text-primary);
          margin: 0 0 1rem 0;
        }

        .categories-hero-sub {
          font-size: 0.95rem;
          line-height: 1.6;
          color: var(--text-secondary);
          margin: 0 0 1.5rem 0;
          max-width: 520px;
        }

        .categories-search-bar {
          width: 100%;
          padding: 11px 14px 11px 40px;
          font-size: 0.9rem;
          border-radius: 12px;
          border: var(--border-width, 1px) solid var(--border-subtle);
          background: var(--bg-secondary);
          color: var(--text-primary);
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .categories-search-bar:focus {
          outline: none;
          border-color: rgba(15, 23, 42, 0.38);
        }
        [data-theme='dark'] .categories-search-bar:focus {
          border-color: #52525B;
        }

        .cat-featured-wrap {
          width: 100%;
          max-width: 460px;
          margin: 0 auto;
        }

        .cat-featured-label {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          letter-spacing: 0.02em;
          margin-bottom: 10px;
        }

        .cat-featured-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        @media (max-width: 440px) {
          .cat-featured-grid {
            grid-template-columns: 1fr;
          }
        }

        .cat-featured-slot {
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

        .cat-featured-slot:hover {
          border-color: var(--accent-primary);
          background: var(--bg-card);
          transform: translateY(-1px);
        }

        .cat-featured-slot:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }

        [data-theme='dark'] .cat-featured-slot {
          background: rgba(255, 255, 255, 0.035);
          border-color: rgba(255, 255, 255, 0.12);
        }

        [data-theme='dark'] .cat-featured-slot:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.35);
        }

        .cat-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
          box-shadow: var(--shadow-hover);
        }
      `}</style>

      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '4rem' }}>
        {/* Categories Hero Banner (Aligned with Tools & Providers) */}
        <div className="page-hero-card">
          <div className="categories-hero-grid">
            {/* Left Column: Headline, Subtitle, CTAs, Search */}
            <div>
              <h1 className="categories-hero-heading">
                Find the right AI tool
                <br />
                for any use case
              </h1>

              <p className="categories-hero-sub">
                Browse hand-curated AI software organized across {categories.length}+ categories — from coding copilots to generative design and autonomous agents.
              </p>

              {/* Action CTAs */}
              <div className="banner-cta-group" style={{ marginBottom: '1.75rem' }}>
                <button
                  onClick={() => {
                    const gridEl = document.getElementById('categories-grid');
                    if (gridEl) gridEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-primary banner-cta-btn"
                  style={{
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    minWidth: '175px',
                  }}
                >
                  Explore categories <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </button>
                <Link
                  href="/submit"
                  className="btn-secondary btn-sheen banner-cta-btn"
                  style={{
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    minWidth: '175px',
                  }}
                >
                  Submit tool <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </Link>
              </div>

              {/* Search Box */}
              <div style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
                <Search size={16} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  aria-label="Search AI categories"
                  placeholder={`Search ${categories.length} categories...`}
                  className="categories-search-bar"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Static 2x2 Top Categories Grid */}
            <div className="cat-featured-wrap">
              <div className="cat-featured-label">
                <span>Top Categories</span>
              </div>
              <div className="cat-featured-grid">
                {topCategories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/category/${slugifyCategory(cat)}`}
                    className="cat-featured-slot"
                  >
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--accent-primary)',
                      flexShrink: 0,
                    }}>
                      <CategoryIcon category={cat} size={18} />
                    </div>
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
                        {cat.replace(/^AI\s+/, '')}
                      </div>
                      <div style={{
                        fontSize: '0.75rem',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        lineHeight: 1.3,
                      }}>
                        {(counts[cat] || 0).toLocaleString()} tools
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Categories Marquee — card style matching tools page */}
        {!search.trim() && (
          <div id="categories-grid" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Browse Categories
              </h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {categories.length} categories available
              </span>
            </div>
            <div className="cat-marquee-container">
              <div className="cat-marquee-track">
                {[...categories, ...categories].map((cat, idx) => (
                  <Link
                    key={`${cat}-${idx}`}
                    href={`/category/${slugifyCategory(cat)}`}
                    className="cat-marquee-card"
                  >
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                      background: 'var(--bg-secondary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: 'var(--border-width, 1px) solid var(--border-subtle)',
                      color: 'var(--accent-primary)',
                    }}>
                      <CategoryIcon category={cat} size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        {cat.replace('AI ', '')}
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                      }}>
                        {counts[cat] || 0} tools
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
            <style>{`
              .cat-marquee-container {
                overflow: hidden;
                position: relative;
                width: 100%;
                padding: 6px 0;
                mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
                -webkit-mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
              }
              .cat-marquee-track {
                display: flex;
                gap: 14px;
                width: max-content;
                animation: catMarquee 300s linear infinite;
              }
              .cat-marquee-track:hover {
                animation-play-state: paused;
              }
              @keyframes catMarquee {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .cat-marquee-card {
                display: flex;
                align-items: center;
                gap: 12px;
                background: var(--bg-card);
                border: var(--border-width, 1px) solid var(--border-subtle);
                border-radius: 14px;
                padding: 9px 16px;
                text-decoration: none;
                min-width: 185px;
                max-width: 215px;
                flex-shrink: 0;
                transition: border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
                box-shadow: var(--shadow-card);
              }
              .cat-marquee-card:hover {
                border-color: var(--accent-primary);
                box-shadow: var(--shadow-hover);
                transform: translateY(-2px);
              }
            `}</style>
          </div>
        )}

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'var(--bg-secondary)', borderRadius: '12px', border: 'var(--border-width, 1px) solid var(--border-subtle)' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: 'var(--text-secondary)' }}>
              <Search size={22} aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>No categories found</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Try adjusting your search query.</p>
          </div>
        ) : (
          <>
            <div className="category-grid">
            {paginated.map((cat) => {
              const count = counts[cat] || 0;
              return (
                <Link
                  key={cat}
                  href={`/category/${slugifyCategory(cat)}`}
                  className="cat-card"
                >
                  <div style={{
                    width: '52px', height: '52px', borderRadius: '14px', flexShrink: 0,
                    background: 'var(--bg-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--text-secondary)', border: 'var(--border-width, 1px) solid var(--border-subtle)',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}>
                    <CategoryIcon category={cat} size={24} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0, lineHeight: 1.2, marginBottom: '4px' }}>
                      {cat.replace('AI ', '')}
                    </h3>
                    {CATEGORY_SHORT_DESCRIPTIONS[cat] && (
                      <p style={{
                        fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4,
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                        overflow: 'hidden', margin: 0, marginBottom: '6px'
                      }}>
                        {CATEGORY_SHORT_DESCRIPTIONS[cat]}
                      </p>
                    )}
                    <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                      <span style={{
                        display: 'inline-block',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        border: 'var(--border-width, 1px) solid var(--border-subtle)',
                        borderRadius: '99px',
                        padding: '2px 8px',
                        background: 'var(--bg-primary)'
                      }}>
                        {count} tools
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {paginated.length < filtered.length && (
            <div style={{ textAlign: 'center', marginTop: '3rem', marginBottom: '1rem' }}>
              <button
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary"
                style={{ padding: '10px 28px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                Load more <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  </>
);
}
