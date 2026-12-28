'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ChevronRight, ArrowRight } from 'lucide-react';
import RotatingBrandGrid from '@/components/home/RotatingBrandGrid';
import ToolLogo from '@/components/tools/ToolLogo';

export interface HeroSearchTool {
  slug: string;
  name: string;
  category: string;
  url: string;
  icon: string;
  favicon_url: string | null;
}

export interface HeroQuickCategory {
  cat: string;
  slug: string;
  count: number;
}

interface HeroSectionProps {
  totalTools: number;
  totalCategories: number;
  tools: HeroSearchTool[];
  quickCategories: HeroQuickCategory[];
}

export default function HeroSection({
  totalTools,
  totalCategories,
  tools,
  quickCategories,
}: HeroSectionProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();

  const { matches, totalMatches } = useMemo(() => {
    if (!trimmedQuery) return { matches: [] as HeroSearchTool[], totalMatches: 0 };
    const q = trimmedQuery.toLowerCase();

    const exactOrStarts: HeroSearchTool[] = [];
    const contains: HeroSearchTool[] = [];

    for (const tool of tools) {
      const nameLower = tool.name.toLowerCase();
      const catLower = tool.category.toLowerCase();
      if (nameLower.startsWith(q)) {
        exactOrStarts.push(tool);
      } else if (nameLower.includes(q) || catLower.includes(q)) {
        contains.push(tool);
      }
    }

    const combined = [...exactOrStarts, ...contains];
    return {
      matches: combined.slice(0, 6),
      totalMatches: combined.length,
    };
  }, [trimmedQuery, tools]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmedQuery]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && activeIndex < matches.length) {
      setIsOpen(false);
      router.push(`/tools/${matches[activeIndex].slug}`);
      return;
    }
    if (trimmedQuery) {
      setIsOpen(false);
      router.push(`/tools?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
      router.push('/tools');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && e.key === 'ArrowDown' && trimmedQuery) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!matches.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < matches.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : matches.length - 1));
    }
  };

  const showDropdown = isOpen && trimmedQuery.length > 0;

  return (
    <section className="hero-wrapper">
      <style>{`
        .hero-wrapper {
          position: relative;
          width: 100%;
          padding: 1.25rem 0 2rem;
        }

        .hero-card {
          position: relative;
          background: transparent;
          border: none;
          border-radius: 0;
          padding: 3rem 0 2.25rem;
          box-shadow: none;
          overflow: visible;
        }
        @media (max-width: 640px) {
          .hero-card { padding: 2rem 0 1.75rem; }
        }

        .hero-bg-clip {
          position: absolute;
          inset: -24px -24px 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }

        /* Subtle Ambient Sheen (Dark Mode only) */
        .hero-bg-glow {
          display: none;
        }
        [data-theme='dark'] .hero-bg-glow {
          display: block;
          position: absolute;
          top: -160px;
          left: 50%;
          transform: translateX(-50%);
          width: 960px;
          height: 460px;
          background: radial-gradient(
            ellipse 68% 52% at 50% 0%,
            rgba(255, 255, 255, 0.05) 0%,
            rgba(255, 255, 255, 0.015) 48%,
            transparent 75%
          );
          pointer-events: none;
        }

        .hero-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          max-width: 920px;
          margin: 0 auto;
        }

        .hero-title {
          font-size: 2.6rem;
          font-weight: 500;
          line-height: 1.12;
          letter-spacing: -0.04em;
          color: var(--text-primary);
          margin: 0 0 1.25rem 0;
        }
        @media (min-width: 640px) {
          .hero-title {
            font-size: 3.5rem;
          }
        }
        @media (min-width: 1024px) {
          .hero-title {
            font-size: 4rem;
          }
        }

        .hero-title-highlight {
          background: linear-gradient(135deg, #18181b 0%, #52525b 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        [data-theme='dark'] .hero-title-highlight {
          background: linear-gradient(135deg, #ffffff 0%, #a1a1aa 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-subtitle {
          font-size: 1.05rem;
          line-height: 1.6;
          color: var(--text-secondary);
          max-width: 660px;
          margin: 0 0 2rem 0;
          letter-spacing: -0.01em;
        }
        @media (min-width: 640px) {
          .hero-subtitle {
            font-size: 1.15rem;
          }
        }

        /* ── Interactive Hero Search & Quick-Jump ── */
        .hero-search-wrap {
          position: relative;
          width: 100%;
          max-width: 640px;
          margin: 0 auto 1.25rem;
          z-index: 30;
        }

        .hero-search-form {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
          background: var(--bg-card);
          border: 1px solid rgba(15, 23, 42, 0.14);
          border-radius: 14px;
          padding: 6px 6px 6px 16px;
          box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06);
          transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
        }
        .hero-search-form:focus-within {
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.18), 0 10px 28px rgba(15, 23, 42, 0.08);
        }
        .hero-search-form:has(.hero-search-field:focus-visible) {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }
        [data-theme='dark'] .hero-search-form {
          background: var(--bg-card);
          border: 1px solid var(--border-glass);
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
        }
        [data-theme='dark'] .hero-search-form:focus-within {
          border-color: var(--accent-primary);
          background: var(--bg-card-hover);
          box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2), 0 12px 32px rgba(0, 0, 0, 0.45);
        }

        .hero-search-field {
          flex: 1;
          min-width: 0;
          border: none;
          background: transparent;
          color: var(--text-primary);
          font-family: inherit;
          font-size: 0.95rem;
          padding: 8px 10px;
          outline: none;
        }
        .hero-search-field::placeholder {
          color: var(--text-muted);
          opacity: 1;
        }

        .hero-search-clear {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          flex-shrink: 0;
          margin-right: 4px;
          transition: background 150ms ease, color 150ms ease;
        }
        .hero-search-clear:hover {
          background: var(--bg-secondary);
          color: var(--text-primary);
        }
        .hero-search-clear:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }

        .hero-search-submit {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 40px;
          padding: 0 18px;
          border-radius: 10px;
          border: none;
          background: var(--accent-primary);
          color: #ffffff;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          flex-shrink: 0;
          transition: background 150ms ease;
        }
        .hero-search-submit:hover {
          background: var(--accent-hover);
        }
        .hero-search-submit:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }

        .hero-search-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          right: 0;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 16px;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.14);
          overflow: hidden;
          text-align: left;
          z-index: 40;
        }
        [data-theme='dark'] .hero-search-dropdown {
          background: var(--bg-card);
          border: 1px solid var(--border-glass);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
        }

        .hero-search-result {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          text-decoration: none;
          color: var(--text-primary);
          transition: background 120ms ease;
        }
        .hero-search-result:hover,
        .hero-search-result[data-active='true'] {
          background: var(--bg-secondary);
        }
        [data-theme='dark'] .hero-search-result:hover,
        [data-theme='dark'] .hero-search-result[data-active='true'] {
          background: rgba(139, 92, 246, 0.14);
        }

        .hero-search-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          border-top: 1px solid var(--border-subtle);
          font-size: 0.825rem;
          font-weight: 500;
          color: var(--accent-text);
          text-decoration: none;
          transition: background 120ms ease;
        }
        .hero-search-footer:hover {
          background: var(--bg-secondary);
        }
        [data-theme='dark'] .hero-search-footer:hover {
          background: rgba(139, 92, 246, 0.12);
        }

        /* Quick-Jump Category Links */
        .hero-quick-row {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 1.75rem;
          max-width: 680px;
        }

        .hero-quick-label {
          font-size: 0.78rem;
          color: var(--text-secondary);
          margin-right: 2px;
        }

        .hero-quick-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 99px;
          font-size: 0.78rem;
          font-weight: 500;
          color: var(--text-primary);
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          text-decoration: none;
          transition: border-color 150ms ease, background 150ms ease, color 150ms ease;
        }
        .hero-quick-chip:hover {
          border-color: var(--accent-primary);
          color: var(--accent-primary);
        }
        .hero-quick-chip:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 2px;
        }
        [data-theme='dark'] .hero-quick-chip {
          background: var(--bg-secondary);
          border-color: var(--border-subtle);
        }
        [data-theme='dark'] .hero-quick-chip:hover {
          background: var(--bg-card-hover);
          border-color: #3E3E46;
          color: #ffffff;
        }

        .hero-quick-count {
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-variant-numeric: tabular-nums;
        }

        /* Action Buttons */
        .hero-cta-group {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 1.75rem;
        }

        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        @media (max-width: 520px) {
          .hero-search-form {
            padding: 5px 5px 5px 12px;
          }
          .hero-search-submit {
            padding: 0 14px;
            font-size: 0.825rem;
          }
        }
      `}</style>

      <div className="container-xl" style={{ position: 'relative', zIndex: 1 }}>
        <div className="hero-card">
          <div className="hero-bg-clip">
            <div className="hero-bg-glow" />
          </div>

          {/* Main Hero Header */}
          <div className="hero-content">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="hero-title"
            >
              The intelligent index for <br />
              <span className="hero-title-highlight">frontier AI tools</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
              className="hero-subtitle"
            >
              Discover, compare, and integrate over {totalTools > 0 ? totalTools.toLocaleString() : '2,700'}+ verified AI software tools across {totalCategories} handpicked categories.
            </motion.p>

            {/* Real Interactive Hero Search & Instant Results */}
            <motion.div
              ref={searchBoxRef}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="hero-search-wrap"
            >
              <form onSubmit={handleSubmit} className="hero-search-form" role="search">
                <label htmlFor="hero-tool-search" className="sr-only">
                  Search AI tools and categories
                </label>
                <Search
                  size={18}
                  aria-hidden="true"
                  style={{ color: 'var(--text-secondary)', flexShrink: 0 }}
                />
                <input
                  ref={inputRef}
                  id="hero-tool-search"
                  type="text"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-controls="hero-search-listbox"
                  aria-autocomplete="list"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setIsOpen(true);
                  }}
                  onFocus={() => {
                    if (trimmedQuery) setIsOpen(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={`Search ${totalTools > 0 ? totalTools.toLocaleString() : '2,700'}+ AI tools (e.g. Cursor, Claude, video editing)...`}
                  className="hero-search-field"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setIsOpen(false);
                      inputRef.current?.focus();
                    }}
                    className="hero-search-clear"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
                <button type="submit" className="hero-search-submit">
                  Search
                </button>
              </form>

              {showDropdown && (
                <div
                  id="hero-search-listbox"
                  role="listbox"
                  aria-label="Matching AI tools"
                  className="hero-search-dropdown"
                >
                  {matches.length > 0 ? (
                    <>
                      {matches.map((tool, idx) => (
                        <Link
                          key={tool.slug}
                          href={`/tools/${tool.slug}`}
                          role="option"
                          aria-selected={idx === activeIndex}
                          data-active={idx === activeIndex}
                          className="hero-search-result"
                          onClick={() => setIsOpen(false)}
                          onMouseEnter={() => setActiveIndex(idx)}
                        >
                          <ToolLogo
                            url={tool.url}
                            icon={tool.icon}
                            favicon_url={tool.favicon_url ?? undefined}
                            size={32}
                            borderRadius={8}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.9rem',
                                fontWeight: 600,
                                color: 'var(--text-primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {tool.name}
                            </div>
                            <div
                              style={{
                                fontSize: '0.76rem',
                                color: 'var(--text-secondary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {tool.category}
                            </div>
                          </div>
                          <ChevronRight size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                        </Link>
                      ))}
                      <Link
                        href={`/tools?q=${encodeURIComponent(trimmedQuery)}`}
                        className="hero-search-footer"
                        onClick={() => setIsOpen(false)}
                      >
                        <span>
                          View all {totalMatches.toLocaleString()} {totalMatches === 1 ? 'result' : 'results'} for &ldquo;{trimmedQuery}&rdquo;
                        </span>
                        <ArrowRight size={14} />
                      </Link>
                    </>
                  ) : (
                    <div style={{ padding: '16px 14px', fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                      No tools matched &ldquo;{trimmedQuery}&rdquo;.{' '}
                      <Link
                        href="/tools"
                        style={{ color: 'var(--accent-text)', fontWeight: 500, textDecoration: 'underline' }}
                        onClick={() => setIsOpen(false)}
                      >
                        Browse full directory
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </motion.div>

            {/* Quick-Jump Category Pills (Real routes & live counts) */}
            {quickCategories.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 }}
                className="hero-quick-row"
              >
                <span className="hero-quick-label">Quick jump:</span>
                {quickCategories.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/category/${item.slug}`}
                    className="hero-quick-chip"
                  >
                    <span>{item.cat.replace(/^AI\s+/, '')}</span>
                    {item.count > 0 && (
                      <span className="hero-quick-count">{item.count}</span>
                    )}
                  </Link>
                ))}
              </motion.div>
            )}

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="hero-cta-group banner-cta-group center"
            >
              <Link
                href="/tools"
                className="btn-primary banner-cta-btn"
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minWidth: '155px',
                }}
              >
                Explore directory <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
              </Link>
              <Link
                href="/submit"
                className="btn-secondary banner-cta-btn"
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  minWidth: '155px',
                }}
              >
                Submit AI tool <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.75 }} />
              </Link>
            </motion.div>
          </div>

          {/* Live Rotating Brand Matrix Bar */}
          <div style={{ position: 'relative', zIndex: 2, marginTop: '0.5rem' }}>
            <RotatingBrandGrid />
          </div>
        </div>
      </div>
    </section>
  );
}
