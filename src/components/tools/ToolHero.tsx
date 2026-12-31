'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import ToolLogo from '@/components/tools/ToolLogo';
import UpvoteButton from '@/components/tools/UpvoteButton';
import ShareButton from '@/components/tools/ShareButton';

interface ToolHeroProps {
  toolName: string;
  toolSlug: string;
  toolUrl: string;
  toolIcon: string | null;         // null → emoji fallback handled inside ToolLogo
  toolFaviconUrl: string | null;  // null → undefined for ToolLogo
  toolTitle: string | null | undefined;
  categories: { cat: string; slug: string }[];
  isRecommended: boolean;
  isNew: boolean;
  openSource: boolean;
  baseUpvotes: number;
}

const ease = [0.22, 1, 0.36, 1] as const;

export default function ToolHero({
  toolName, toolSlug, toolUrl, toolIcon, toolFaviconUrl,
  toolTitle, categories, isRecommended, isNew, openSource, baseUpvotes,
}: ToolHeroProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [toolSlug]);

  const showSubtitle =
    Boolean(toolTitle) &&
    toolTitle!.trim().toLowerCase() !== toolName.trim().toLowerCase();

  return (
    <>
      <style>{`
        .tool-hero-canvas {
          position: relative;
          padding: 0.25rem 0 2rem;
          border-bottom: 1px solid var(--border-subtle);
        }
        .tool-hero-header-row {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 6px;
        }
        .tool-hero-badges {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
        }
        @media (max-width: 640px) {
          .tool-hero-canvas { padding: 0.25rem 0 1.5rem; }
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
          transition: border-color 150ms ease, color 150ms ease;
        }
        .tool-category-pill:hover {
          border-color: var(--accent-primary);
          color: var(--accent-primary);
        }
      `}</style>

      <motion.div
        className="tool-hero-canvas"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem', flexWrap: 'wrap' }}>

          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease, delay: 0.05 }}
          >
            <ToolLogo
              url={toolUrl}
              icon={toolIcon ?? '🤖'}
              favicon_url={toolFaviconUrl ?? undefined}
              size={68}
              borderRadius={16}
            />
          </motion.div>

          <div style={{ flex: 1, minWidth: 'min(100%, 220px)' }}>

            {/* Name + Status Badges row */}
            <motion.div
              className="tool-hero-header-row"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease, delay: 0.08 }}
            >
              <h1 style={{ fontSize: '1.9rem', fontWeight: 500, letterSpacing: '-0.035em', margin: 0, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                {toolName}
              </h1>

              {(isRecommended || isNew || openSource) && (
                <div className="tool-hero-badges">
                  {isRecommended && (
                    <span className="monochrome-pill-badge">
                      <span>Recommended</span>
                    </span>
                  )}
                  {isNew && (
                    <span className="badge-new">
                      <span>New</span>
                    </span>
                  )}
                  {openSource && (
                    <span className="monochrome-pill-badge">
                      <span>Open Source</span>
                    </span>
                  )}
                </div>
              )}
            </motion.div>

            {/* Subtitle (only when distinct from toolName) */}
            {showSubtitle && (
              <motion.h2
                style={{ fontSize: '0.95rem', fontWeight: 400, color: 'var(--text-secondary)', marginBottom: '0.95rem', marginTop: 0, lineHeight: 1.5 }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.14 }}
              >
                {toolTitle}
              </motion.h2>
            )}

            {/* Category badges */}
            <motion.div
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: showSubtitle ? 0 : '0.6rem', marginBottom: '1.25rem' }}
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } },
              }}
            >
              {categories.map(({ cat, slug }) => (
                <motion.div
                  key={cat}
                  variants={{
                    hidden: { opacity: 0, scale: 0.88 },
                    show: { opacity: 1, scale: 1, transition: { duration: 0.3, ease } },
                  }}
                >
                  <Link href={`/category/${slug}`} style={{ textDecoration: 'none' }}>
                    <span className="tool-category-pill">{cat}</span>
                  </Link>
                </motion.div>
              ))}
            </motion.div>

            {/* CTA buttons */}
            <motion.div
              style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.07, delayChildren: 0.28 } },
              }}
            >
              {[
                <motion.a
                  key="visit"
                  href={`/go/${toolSlug}`}
                  className="btn-primary"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ padding: '8px 18px', fontSize: '0.85rem', gap: '6px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center' }}
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease } } }}
                >
                  Visit {toolName} <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                </motion.a>,

                <motion.div
                  key="upvote"
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease } } }}
                >
                  <UpvoteButton toolSlug={toolSlug} initialUpvotes={baseUpvotes} />
                </motion.div>,

                <motion.div
                  key="share"
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease } } }}
                >
                  <ShareButton toolName={toolName} toolTitle={toolTitle || ''} toolSlug={toolSlug} />
                </motion.div>,
              ].filter(Boolean)}
            </motion.div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
