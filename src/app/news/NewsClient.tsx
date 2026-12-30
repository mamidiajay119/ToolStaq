'use client';

import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, X, Calendar, Clock, Eye, TrendingUp, Flame, Sparkles, Bot, Code2, Globe, ShieldCheck, Newspaper, ChevronRight } from 'lucide-react';
import type { NewsArticle } from './page';
import NewsletterForm from '@/components/news/NewsletterForm';
import ToolLogo from '@/components/tools/ToolLogo';

interface NewsClientProps {
  newsArticles: NewsArticle[];
  topArticles: NewsArticle[];
}

const CATEGORIES = ['All', 'Frontier Models', 'AI Agents', 'Open Source', 'Regulation', 'AI News'];

const CATEGORY_COLORS: Record<string, string> = {
  'Frontier Models': '#8b5cf6',
  'AI Agents': '#0891b2',
  'Open Source': '#059669',
  'Regulation': '#e11d48',
  'AI News': '#ea580c',
};

const CATEGORY_ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; className?: string; strokeWidth?: number }>> = {
  'Frontier Models': Sparkles,
  'AI Agents': Bot,
  'Open Source': Code2,
  'Regulation': ShieldCheck,
  'AI News': Newspaper,
};

function trackView(slug: string) {
  fetch('/api/news/view', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug }),
  }).catch(() => {});
}

const CATEGORY_COVER_CLASS: Record<string, string> = {
  'Frontier Models': 'news-cover--violet',
  'AI Agents': 'news-cover--cyan',
  'Open Source': 'news-cover--emerald',
  'Regulation': 'news-cover--rose',
  'AI News': 'news-cover--amber',
};

function getPublisherUrl(articleUrl?: string, source?: string): string {
  if (articleUrl) {
    try {
      const parsed = new URL(articleUrl);
      return `${parsed.protocol}//${parsed.hostname}`;
    } catch {
      // fall through
    }
  }
  if (source && source.includes('.')) {
    return `https://${source.replace(/^https?:\/\//, '').split('/')[0]}`;
  }
  return '';
}

function ArticleImage({ image_url, category, title, source, articleUrl, size = 'sm' }: {
  image_url?: string;
  category: string;
  title: string;
  source?: string;
  articleUrl?: string;
  size?: 'sm' | 'lg';
}) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const h = size === 'lg' ? '160px' : '54px';
  const w = size === 'lg' ? '100%' : '54px';
  const radius = size === 'lg' ? '12px 12px 0 0' : '10px';
  const coverClass = CATEGORY_COVER_CLASS[category] || 'news-cover--violet';
  const publisherUrl = getPublisherUrl(articleUrl, source);
  const publisherLabel = (source || 'AI News').replace(/^www\./i, '');
  const initial = publisherLabel.charAt(0).toUpperCase() || 'A';

  // Route all external images through our server-side proxy to bypass
  // hotlink protection and CORS restrictions on Reddit, Medium, etc.
  const proxySrc = image_url
    ? `/api/image-proxy?url=${encodeURIComponent(image_url)}`
    : null;

  return (
    <div style={{ position: 'relative', width: w, height: h, flexShrink: 0, borderRadius: radius, overflow: 'hidden' }}>
      {/* Authored Publisher Cover fallback (shown when no image or while loading) */}
      <div className={`news-cover-surface ${coverClass}`}>
        {size === 'lg' ? (
          <>
            <span aria-hidden="true" className="news-cover-watermark">
              {initial}
            </span>
            <div className="news-cover-lockup">
              <ToolLogo url={publisherUrl} size={36} />
              <div style={{ minWidth: 0, textAlign: 'left' }}>
                <div className="news-cover-source">{publisherLabel}</div>
                <div className="news-cover-category">{category}</div>
              </div>
            </div>
          </>
        ) : (
          <ToolLogo url={publisherUrl} size={36} />
        )}
      </div>

      {/* Image overlay — fades in only on successful load */}
      {proxySrc && !imgError && (
        <img
          src={proxySrc}
          alt={title}
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            opacity: imgLoaded ? 1 : 0,
            transition: 'opacity 250ms ease',
            zIndex: 2,
          }}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
        />
      )}
    </div>
  );
}

export default function NewsClient({ newsArticles, topArticles }: NewsClientProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(8);

  const marqueeArticles = useMemo(() => {
    const pool = newsArticles.slice(0, 10);
    if (pool.length === 0) return [];
    return [...pool, ...pool];
  }, [newsArticles]);

  const isFiltering = search.trim() !== '' || activeCategory !== 'All';

  const filtered = useMemo(() => {
    let list = newsArticles;
    const q = search.toLowerCase().trim();
    if (q) {
      list = list.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q)
      );
    }
    if (activeCategory !== 'All') {
      list = list.filter(a => a.category === activeCategory);
    }
    return list;
  }, [search, activeCategory, newsArticles]);

  const filteredTop = useMemo(() => {
    if (!isFiltering) return topArticles;
    return filtered.slice(0, 3);
  }, [isFiltering, topArticles, filtered]);

  const gridArticles = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  return (
    <>
      <style>{`
        /* ── Monochrome News Placeholder Tile ── */
        .news-placeholder-tile {
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
        }
        [data-theme='dark'] .news-placeholder-tile {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .news-placeholder-icon {
          color: var(--text-muted);
        }
        [data-theme='dark'] .news-placeholder-icon {
          color: #a1a1aa;
        }

        /* ── Authored Publisher Cover Surfaces (fallback when article has no image) ── */
        .news-cover-surface {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem 1.25rem;
          overflow: hidden;
          border-bottom: 1px solid var(--border-subtle);
        }

        .news-cover--violet {
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.08) 0%, rgba(124, 58, 237, 0.02) 100%);
        }
        .news-cover--cyan {
          background: linear-gradient(135deg, rgba(8, 145, 178, 0.09) 0%, rgba(8, 145, 178, 0.02) 100%);
        }
        .news-cover--emerald {
          background: linear-gradient(135deg, rgba(5, 150, 105, 0.09) 0%, rgba(5, 150, 105, 0.02) 100%);
        }
        .news-cover--rose {
          background: linear-gradient(135deg, rgba(225, 29, 72, 0.08) 0%, rgba(225, 29, 72, 0.02) 100%);
        }
        .news-cover--amber {
          background: linear-gradient(135deg, rgba(217, 119, 6, 0.09) 0%, rgba(217, 119, 6, 0.02) 100%);
        }

        [data-theme='dark'] .news-cover--violet {
          background: linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(28, 28, 31, 0.9) 100%);
        }
        [data-theme='dark'] .news-cover--cyan {
          background: linear-gradient(135deg, rgba(34, 211, 238, 0.14) 0%, rgba(28, 28, 31, 0.9) 100%);
        }
        [data-theme='dark'] .news-cover--emerald {
          background: linear-gradient(135deg, rgba(52, 211, 153, 0.14) 0%, rgba(28, 28, 31, 0.9) 100%);
        }
        [data-theme='dark'] .news-cover--rose {
          background: linear-gradient(135deg, rgba(251, 113, 133, 0.14) 0%, rgba(28, 28, 31, 0.9) 100%);
        }
        [data-theme='dark'] .news-cover--amber {
          background: linear-gradient(135deg, rgba(251, 191, 36, 0.14) 0%, rgba(28, 28, 31, 0.9) 100%);
        }

        .news-cover-watermark {
          position: absolute;
          right: 12px;
          bottom: -22px;
          font-size: 6.5rem;
          font-weight: 700;
          line-height: 1;
          color: var(--text-primary);
          opacity: 0.05;
          pointer-events: none;
          user-select: none;
          letter-spacing: -0.05em;
        }

        .news-cover-lockup {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 8px 14px 8px 10px;
          border-radius: 12px;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
          max-width: 100%;
        }

        [data-theme='dark'] .news-cover-lockup {
          background: rgba(24, 24, 28, 0.85);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
        }

        .news-cover-source {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--text-primary);
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 190px;
        }

        .news-cover-category {
          font-size: 0.72rem;
          color: var(--text-secondary);
          line-height: 1.25;
          white-space: nowrap;
        }

        /* ── News Hero Layout & Lead Story Card ── */
        .news-hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 2.25rem;
          align-items: center;
        }
        @media (min-width: 900px) {
          .news-hero-grid { grid-template-columns: 1.15fr 0.85fr; }
        }

        .news-hero-heading {
          font-size: 2.4rem;
          font-weight: 500;
          line-height: 1.15;
          letter-spacing: -0.035em;
          color: var(--text-primary);
          margin: 0 0 1rem 0;
        }

        .news-hero-sub {
          font-size: 0.95rem;
          line-height: 1.6;
          color: var(--text-secondary);
          margin: 0 0 1.5rem 0;
          max-width: 500px;
        }

        .news-search-bar {
          width: 100%;
          padding: 10px 14px 10px 40px;
          font-size: 0.9rem;
          border-radius: 12px;
          border: var(--border-width, 1px) solid var(--border-subtle);
          background: var(--bg-secondary);
          color: var(--text-primary);
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .news-search-bar:focus {
          outline: none;
          border-color: rgba(15, 23, 42, 0.38);
        }
        [data-theme='dark'] .news-search-bar:focus {
          border-color: #52525B;
        }

        .news-vertical-marquee {
          position: relative;
          height: 276px;
          overflow: hidden;
          width: 100%;
          mask-image: linear-gradient(to bottom, transparent, black 12%, black 88%, transparent);
          -webkit-mask-image: linear-gradient(to bottom, transparent, black 12%, black 88%, transparent);
        }

        .news-vertical-track {
          display: flex;
          flex-direction: column;
          gap: 10px;
          animation: newsMarqueeUp 34s linear infinite;
          will-change: transform;
        }

        .news-vertical-marquee:hover .news-vertical-track,
        .news-vertical-marquee:focus-within .news-vertical-track {
          animation-play-state: paused;
        }

        @keyframes newsMarqueeUp {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }

        @media (prefers-reduced-motion: reduce) {
          .news-vertical-marquee {
            overflow-y: auto;
            mask-image: none;
            -webkit-mask-image: none;
          }
          .news-vertical-track {
            animation: none;
          }
        }

        .news-marquee-title-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          text-decoration: none;
          color: var(--text-primary);
          transition: border-color 150ms ease, background 150ms ease;
        }
        .news-marquee-title-card:hover {
          border-color: var(--accent-primary);
          background: var(--bg-card);
        }
        .news-marquee-title-card:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }
        [data-theme='dark'] .news-marquee-title-card {
          background: rgba(255, 255, 255, 0.035);
          border-color: rgba(255, 255, 255, 0.12);
        }
        [data-theme='dark'] .news-marquee-title-card:hover {
          background: rgba(255, 255, 255, 0.07);
          border-color: rgba(255, 255, 255, 0.35);
        }

        /* ── Centered Category Pills Bar ── */
        .news-category-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          overflow-x: auto;
          flex-wrap: nowrap;
          white-space: nowrap;
          margin-bottom: 2.5rem;
          padding: 8px 4px 1rem;
          border-bottom: 1px solid var(--border-subtle);
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .news-category-bar::-webkit-scrollbar {
          display: none;
        }

        /* ── Monochrome Category Badges ── */
        .mono-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 9px;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 500;
          letter-spacing: -0.01em;
          background: rgba(0, 0, 0, 0.04);
          border: 1px solid rgba(0, 0, 0, 0.08);
          color: var(--text-primary);
          flex-shrink: 0;
        }
        [data-theme='dark'] .mono-badge {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: #ededed;
        }
        .news-pill {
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
        }
        @media (pointer: coarse) {
          .news-pill {
            min-height: 44px;
          }
        }

        .news-pill:hover {
          border-color: rgba(0, 0, 0, 0.2);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
          color: #09090b;
        }

        .news-pill.active {
          background: #0f172a;
          border-color: #0f172a;
          color: #ffffff;
          font-weight: 600;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.18);
        }

        [data-theme='dark'] .news-pill {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.1);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          color: #a1a1aa;
        }
        [data-theme='dark'] .news-pill:hover {
          background: rgba(255, 255, 255, 0.09);
          border-color: rgba(255, 255, 255, 0.2);
          color: #f4f4f5;
        }
        [data-theme='dark'] .news-pill.active {
          background: #ffffff;
          border-color: #ffffff;
          color: #09090b;
          font-weight: 600;
          box-shadow: 0 4px 14px rgba(255, 255, 255, 0.15);
        }

        /* ── Top This Week & Grid Cards ── */
        .top-card {
          display: flex;
          flex-direction: column;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 14px;
          overflow: hidden;
          text-decoration: none;
          flex: 1;
          min-width: 0;
          transition: transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
          box-shadow: var(--shadow-card);
        }
        .top-card:hover {
          transform: translateY(-3px);
          border-color: rgba(139,92,246,0.4);
          box-shadow: var(--shadow-hover);
        }
        .top-card-body { padding: 1rem 1.1rem 1.1rem; display: flex; flex-direction: column; gap: 8px; flex: 1; }

        .news-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
          margin-bottom: 2rem;
        }
        @media (min-width: 640px) {
          .news-grid { grid-template-columns: repeat(2, 1fr); }
        }
        .news-card {
          display: flex;
          gap: 14px;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 14px;
          padding: 1rem;
          text-decoration: none;
          align-items: flex-start;
          transition: transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
          box-shadow: var(--shadow-card);
        }
        .news-card:hover {
          transform: translateY(-2px);
          border-color: rgba(139,92,246,0.35);
          box-shadow: var(--shadow-hover);
        }

        .top-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        @media (min-width: 640px) { .top-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (min-width: 900px) { .top-grid { grid-template-columns: repeat(3, 1fr); } }
      `}</style>

      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '4rem' }}>
        {/* News Hero Card Banner */}
        <div className="page-hero-card">
          <div className="news-hero-grid">
            {/* Left Column: Headline, Subtitle, CTAs, Search */}
            <div>
              <h1 className="news-hero-heading">
                The signal is real.<br />AI news, simplified.
              </h1>
              
              <p className="news-hero-sub">
                Curated breakthroughs, model releases, and engineering trends across frontier AI. No noise, just verified intel.
              </p>

              {/* Action CTAs */}
              <div className="banner-cta-group" style={{ marginBottom: '1.5rem' }}>
                <button
                  onClick={() => {
                    const gridEl = document.getElementById('news-articles-grid');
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
                    minWidth: '175px',
                  }}
                >
                  Read latest news <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </button>
                <a
                  href="#newsletter-signup"
                  className="btn-secondary banner-cta-btn"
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
                  Subscribe to briefings <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </a>
              </div>

              {/* Search Box */}
              <div style={{ position: 'relative', maxWidth: '480px', width: '100%' }}>
                <Search size={16} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setVisibleCount(8); }}
                  aria-label="Search AI news"
                  placeholder="Search AI news, models, companies..."
                  className="news-search-bar"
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

            {/* Right Column: Upward-Flowing News Title Card Marquee */}
            {marqueeArticles.length > 0 && (
              <div className="news-vertical-marquee" aria-label="Latest AI headlines">
                <div className="news-vertical-track">
                  {marqueeArticles.map((article, idx) => {
                    const IconComponent = CATEGORY_ICONS[article.category] || Newspaper;
                    return (
                      <a
                        key={`${article.id}-${idx}`}
                        href={article.url || `/news/${article.slug}`}
                        target={article.url ? '_blank' : undefined}
                        rel={article.url ? 'noopener noreferrer' : undefined}
                        className="news-marquee-title-card"
                        onClick={() => trackView(article.slug)}
                      >
                        <div style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '9px',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--accent-primary)',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}>
                          <IconComponent size={16} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{
                            fontSize: '0.86rem',
                            fontWeight: 600,
                            lineHeight: 1.35,
                            color: 'var(--text-primary)',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}>
                            {article.title}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                            <span>{article.category}</span>
                            <span aria-hidden="true">·</span>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {article.source}
                            </span>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Top This Week (cascade animation) ── */}
        {filteredTop.length > 0 && (
          <section style={{ marginBottom: '2.5rem' }}>
            <motion.div
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}
            >
              <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Top Stories
              </h2>
            </motion.div>

            {/* Stagger container: each card cascades in fast */}
            <motion.div
              className="top-grid"
              initial="show"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.05 } },
              }}
            >
              {filteredTop.map((article) => (
                <motion.a
                  key={article.id}
                  href={article.url || `/news/${article.slug}`}
                  target={article.url ? '_blank' : undefined}
                  rel={article.url ? 'noopener noreferrer' : undefined}
                  className="top-card"
                  onClick={() => trackView(article.slug)}
                  variants={{
                    hidden: { opacity: 1, y: 0, scale: 1 },
                    show: {
                      opacity: 1, y: 0, scale: 1,
                      transition: { duration: 0.2 },
                    },
                  }}
                  whileHover={{ y: -3, transition: { duration: 0.18 } }}
                >
                  <ArticleImage image_url={article.image_url} category={article.category} title={article.title} source={article.source} articleUrl={article.url} size="lg" />
                  <div className="top-card-body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="mono-badge">
                        {article.category}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{article.source}</span>
                    </div>
                    <h3 style={{ fontSize: '0.975rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4, margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {article.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: 'auto', paddingTop: '6px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Calendar size={12} /> {article.date}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} /> {article.readTime}
                      </span>
                      {article.view_count > 0 && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                          <Eye size={12} /> {article.view_count.toLocaleString()} {article.view_count === 1 ? 'read' : 'reads'}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.a>
              ))}
            </motion.div>
          </section>
        )}

        {/* ── Centered Category Pills Bar ── */}
        <div id="news-articles-grid" className="news-category-bar hide-scroll">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`news-pill${activeCategory === cat ? ' active' : ''}`}
              onClick={() => { setActiveCategory(cat); setVisibleCount(8); }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* ── Article Grid ── */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-subtle)', marginBottom: '5rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>No articles found</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Try adjusting your search or selecting a different category.</p>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                {isFiltering ? `${filtered.length} Result${filtered.length !== 1 ? 's' : ''}` : 'All Articles'}
              </h2>
              {isFiltering && (
                <button
                  onClick={() => { setSearch(''); setActiveCategory('All'); setVisibleCount(8); }}
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                >
                  Clear filters <X size={12} />
                </button>
              )}
            </div>
            <div className="news-grid">
              {gridArticles.map((article) => (
                <a
                  key={article.id}
                  href={article.url || `/news/${article.slug}`}
                  target={article.url ? '_blank' : undefined}
                  rel={article.url ? 'noopener noreferrer' : undefined}
                  className="news-card"
                  onClick={() => trackView(article.slug)}
                >
                  <ArticleImage image_url={article.image_url} category={article.category} title={article.title} source={article.source} articleUrl={article.url} size="sm" />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="mono-badge">
                        {article.category}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {article.source}
                      </span>
                    </div>
                    <h3 style={{
                      fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4, margin: 0,
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>
                      {article.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Calendar size={12} /> {article.date}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} /> {article.readTime}
                      </span>
                      {article.view_count > 0 && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                          <Eye size={12} /> {article.view_count.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>

            {filtered.length > visibleCount && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem', marginBottom: '3rem' }}>
                <button
                  onClick={() => setVisibleCount(prev => prev + 8)}
                  className="btn-secondary"
                  style={{
                    padding: '10px 26px',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  Load more articles <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
                </button>
              </div>
            )}
          </>
        )}

        {/* ── Newsletter ── */}
        <section id="newsletter-signup" style={{ marginTop: '5.5rem', marginBottom: '2rem' }}>
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 400, marginBottom: '0.75rem', letterSpacing: '-0.01em', textAlign: 'center' }}>Subscribe to AI Updates</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.75rem', maxWidth: '460px', margin: '0 auto 1.75rem', lineHeight: 1.5, textAlign: 'center' }}>
              Get a weekly summary of the most important AI tool launches and news stories sent straight to your inbox.
            </p>
            <NewsletterForm />
          </div>
        </section>

      </div>
    </>
  );
}
