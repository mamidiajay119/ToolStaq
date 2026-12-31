import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  Zap, Globe, ChevronRight,
  Code2, Lock, Gift, RefreshCw, Users, ArrowRight, Shield
} from 'lucide-react';
import { getToolBySlug, getPricingLabel, slugifyCategory, getToolDescription, getToolsByNames, getInitialUpvotes } from '@/lib/tools';
import type { Tool } from '@/types/tool';
import ToolCard from '@/components/tools/ToolCard';
import ToolHero from '@/components/tools/ToolHero';
import GitHubHealthCard from '@/components/tools/GitHubHealthCard';
import ProductHuntLaunchCard from '@/components/tools/ProductHuntLaunchCard';
import ToolHNDiscussionsCard from '@/components/tools/ToolHNDiscussionsCard';
import ToolPreviewCard from '@/components/tools/ToolPreviewCard';
import ToolVideoCard from '@/components/tools/ToolVideoCard';
import { getGitHubMetricsByEntity } from '@/lib/github';
import { getToolHNDiscussionsBySlug } from '@/lib/hn';
import { getProductHuntLaunchByToolSlug } from '@/lib/producthunt';
import { getToolScreenshotBySlug } from '@/lib/screenshots';
import { getToolVideoBySlug, toIso8601Duration } from '@/lib/youtube';

import { getAbsoluteUrl, getOgImageUrl } from '@/lib/siteConfig';
import { urlToFaviconSrc } from '@/lib/favicon';

// Render dynamically so daily GitHub health & YouTube video syncs appear immediately without rebuilds.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found' };

  const pricingLabel = getPricingLabel(tool);
  const desc = tool.decision_summary || getToolDescription(tool);
  const pageUrl = getAbsoluteUrl(`/tools/${slug}`);
  const logoSrc = tool.favicon_url || urlToFaviconSrc(tool.url);

  const ogImage = getOgImageUrl({
    title: tool.tool_name,
    subtitle: desc.slice(0, 160),
    category: tool.primary_category,
    type: 'AI Tool Review',
    logo: logoSrc,
  });

  return {
    title: `${tool.tool_name} — ${tool.primary_category} Tool Review, Pricing & Alternatives`,
    description: desc.slice(0, 160),
    openGraph: {
      title: `${tool.tool_name} | toolstaq`,
      description: desc.slice(0, 160),
      url: pageUrl,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${tool.tool_name} — AI Tool Review & Pricing`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${tool.tool_name} | toolstaq`,
      description: desc.slice(0, 160),
      images: [ogImage],
    },
    alternates: {
      canonical: pageUrl,
    },
  };
}

function Badge({ label, variant = 'violet' }: { label: string; variant?: string }) {
  return <span className={`badge badge-${variant}`}>{label}</span>;
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();

  const pricingLabel = getPricingLabel(tool);
  const categorySlug = slugifyCategory(tool.primary_category);
  const baseUpvotes = getInitialUpvotes(tool.slug, tool.is_recommended);

  // Fetch alternative tools, live GitHub health metrics (open-source only), tutorial videos, website preview, HN discussions, and PH launch in parallel
  const altNames = (tool.alternatives || []).slice(0, 3);
  const [alternativeTools, githubMetrics, toolVideo, toolScreenshot, hnDiscussions, phLaunch] = await Promise.all([
    getToolsByNames(altNames),
    tool.open_source ? getGitHubMetricsByEntity('tool', tool.slug) : Promise.resolve(null),
    getToolVideoBySlug(tool.slug),
    getToolScreenshotBySlug(tool.slug),
    getToolHNDiscussionsBySlug(tool.slug),
    getProductHuntLaunchByToolSlug(tool.slug),
  ]);

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.tool_name,
    applicationCategory: tool.primary_category,
    operatingSystem: tool.deployment,
    url: tool.url,
    offers: tool.starting_price_usd
      ? {
          '@type': 'Offer',
          price: tool.starting_price_usd,
          priceCurrency: 'USD',
        }
      : { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: getToolDescription(tool),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tools', item: getAbsoluteUrl('/tools') },
      { '@type': 'ListItem', position: 2, name: tool.primary_category, item: getAbsoluteUrl(`/category/${categorySlug}`) },
      { '@type': 'ListItem', position: 3, name: tool.tool_name, item: getAbsoluteUrl(`/tools/${slug}`) },
    ],
  };

  const videoLd = toolVideo?.video_id
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: toolVideo.title || `${tool.tool_name} Tutorial & Walkthrough`,
        description: `Tutorial and walkthrough video for ${tool.tool_name} (${tool.primary_category}).`,
        thumbnailUrl: toolVideo.thumbnail_url || `https://i.ytimg.com/vi/${toolVideo.video_id}/hqdefault.jpg`,
        uploadDate: toolVideo.published_at || undefined,
        duration: toIso8601Duration(toolVideo.duration_seconds),
        embedUrl: `https://www.youtube-nocookie.com/embed/${toolVideo.video_id}`,
        contentUrl: `https://www.youtube.com/watch?v=${toolVideo.video_id}`,
      }
    : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {videoLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoLd) }} />
      )}

      <style>{`
        .tool-breadcrumb {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-bottom: 2rem;
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
        }
        .tool-breadcrumb a {
          color: var(--text-secondary);
          text-decoration: none;
          transition: color 150ms ease;
        }
        .tool-breadcrumb a:hover {
          color: var(--accent-primary);
        }
      `}</style>

      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '4rem' }}>
        {/* Breadcrumb */}
        <nav className="tool-breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/tools">Tools</Link>
          <span>/</span>
          <Link href={`/category/${categorySlug}`}>
            {tool.primary_category}
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{tool.tool_name}</span>
        </nav>

        <div className="tool-page-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '3rem', alignItems: 'start' }}>
          {/* ── Main Content (Editorial Canvas) ── */}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Hero — canvas-first animated client component */}
            <ToolHero
              toolName={tool.tool_name}
              toolSlug={tool.slug}
              toolUrl={tool.url}
              toolIcon={tool.icon ?? null}
              toolFaviconUrl={tool.favicon_url ?? null}
              toolTitle={tool.title ?? null}
              categories={tool.category.map((cat) => ({ cat, slug: slugifyCategory(cat) }))}
              isRecommended={!!tool.is_recommended}
              isNew={!!tool.is_new}
              openSource={!!tool.open_source}
              baseUpvotes={baseUpvotes}
            />

            {/* ── Body Sections (clean whitespace rhythm, no repeating dividers) ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3.25rem', paddingTop: '2.5rem' }}>
              {/* Overview + Focus Area */}
              <section>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '0.65rem', marginTop: 0 }}>
                  Overview
                </h2>
                <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.75, margin: 0 }}>
                  {getToolDescription(tool)}
                </p>

                {tool.focus_area && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.6, marginTop: '0.85rem', marginBottom: 0 }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Focus Area:</span>{' '}
                    {tool.focus_area}
                  </p>
                )}
              </section>

              {/* Website Preview — automated Browserless landing page screenshot */}
              {toolScreenshot && (
                <ToolPreviewCard
                  screenshot={toolScreenshot}
                  toolName={tool.tool_name}
                  toolSlug={tool.slug}
                  toolUrl={tool.url}
                  embedded
                />
              )}

              {/* Tutorials & Walkthroughs — right after Preview for immediate visual evaluation */}
              {toolVideo && (
                <ToolVideoCard video={toolVideo} toolName={tool.tool_name} embedded />
              )}

              {/* Core Features */}
              {(tool.core_features_rich || tool.core_features.length > 0) && (
                <section>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '1rem', marginTop: 0 }}>
                    Core Features &amp; Capabilities
                  </h2>
                  {tool.core_features_rich ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {tool.core_features_rich.split('\n').filter(Boolean).map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <ChevronRight size={14} strokeWidth={2.5} style={{ color: 'var(--text-primary)', flexShrink: 0, marginTop: '4px' }} />
                          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.replace(/^[•-]\s*/, '')}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {tool.core_features.map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <ChevronRight size={14} strokeWidth={2.5} style={{ color: 'var(--text-primary)', flexShrink: 0, marginTop: '4px' }} />
                          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Best For — merged use cases + personas */}
              {(() => {
                const GENERIC = new Set(['Writing long-form SEO blog articles']);
                const cleanBestFor = tool.best_for.filter((b) => !GENERIC.has(b));
                const hasContent = cleanBestFor.length > 0 || tool.target_user_persona.length > 0;
                return hasContent && (
                  <section>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '1rem', marginTop: 0 }}>
                      Best For
                    </h2>
                    {cleanBestFor.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: tool.target_user_persona.length > 0 ? '1rem' : 0 }}>
                        {cleanBestFor.map((b, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                            <ChevronRight size={14} strokeWidth={2.5} style={{ color: 'var(--text-primary)', flexShrink: 0, marginTop: '4px' }} />
                            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{b}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {tool.target_user_persona.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {tool.target_user_persona.map((p) => (
                          <span key={p} className="monochrome-pill-badge-sm">{p}</span>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* Integrations */}
              {tool.integrations.length > 0 && (
                <section>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '1rem', marginTop: 0 }}>
                    Integrations
                  </h2>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {tool.integrations.map((int) => (
                      <span key={int} className="monochrome-pill-badge-sm">{int}</span>
                    ))}
                  </div>
                </section>
              )}

              {/* Technical Architecture */}
              {tool.technical_architecture && (
                <section>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '1rem', marginTop: 0 }}>
                    Architecture &amp; Security
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tool.technical_architecture.split('\n').filter(Boolean).map((f, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        <ChevronRight size={14} strokeWidth={2.5} style={{ color: 'var(--text-primary)', flexShrink: 0, marginTop: '4px' }} />
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.replace(/^[•-]\s*/, '')}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Pricing Details */}
              {tool.pricing_details && (
                <section>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', letterSpacing: '-0.025em', marginBottom: '1rem', marginTop: 0 }}>
                    Pricing Details
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tool.pricing_details.split('\n').filter(Boolean).map((f, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        <ChevronRight size={14} strokeWidth={2.5} style={{ color: 'var(--text-primary)', flexShrink: 0, marginTop: '4px' }} />
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.replace(/^[•-]\s*/, '')}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>

          {/* ── Sidebar ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', position: 'sticky', top: '80px', minWidth: 0 }}>
            {/* Quick Info + Inline Compare CTA */}
            <div>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.75rem', paddingLeft: '2px', marginTop: 0 }}>
                Quick Info
              </h3>
              <div className="glass-card" style={{ padding: '1.25rem 1.35rem', borderRadius: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { label: 'Pricing', value: pricingLabel },
                    { label: 'Complexity', value: tool.complexity_level },
                    { label: 'Deployment', value: tool.deployment },
                    { label: 'Time to Value', value: tool.time_to_value },
                    { label: 'API Available', value: tool.has_api ? 'Yes' : 'No' },
                    { label: 'Free Trial', value: tool.free_trial ? 'Yes' : 'No' },
                    { label: 'Open Source', value: tool.open_source ? 'Yes' : 'No' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '6px' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 400, color: 'var(--text-secondary)' }}>{label}</span>
                      <span style={{ fontSize: '0.84rem', fontWeight: 400, color: 'var(--text-primary)', textAlign: 'right' }}>{value}</span>
                    </div>
                  ))}
                </div>

                <div style={{ height: '1px', background: 'var(--border-subtle)', margin: '0.85rem 0 0.95rem' }} />

                <Link
                  href={`/compare?tool=${tool.slug}`}
                  className="btn-secondary"
                  style={{ padding: '9px 14px', fontSize: '0.84rem', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%', textDecoration: 'none' }}
                >
                  Compare {tool.tool_name} <ChevronRight size={14} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                </Link>
              </div>
            </div>

            {/* Open-Source Health (only rendered when a verified GitHub repo is synced) */}
            {githubMetrics && <GitHubHealthCard metrics={githubMetrics} />}

            {/* Hacker News Developer Discussions (only rendered when verified threads exist) */}
            {hnDiscussions && (
              <ToolHNDiscussionsCard discussions={hnDiscussions} toolName={tool.tool_name} />
            )}

            {/* Product Hunt Launch Badge (only rendered when matched to a PH launch) */}
            {phLaunch && <ProductHuntLaunchCard launch={phLaunch} toolName={tool.tool_name} />}

            {/* Alternatives */}
            {alternativeTools.length > 0 && (
              <div>
                <h3 style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.75rem', paddingLeft: '2px', marginTop: 0 }}>
                  Alternatives to {tool.tool_name}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {alternativeTools.map((altTool) => (
                    <ToolCard key={altTool.slug} tool={altTool} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Responsive overrides */}
        <style>{`
          @media (max-width: 900px) {
            .tool-page-grid { grid-template-columns: minmax(0, 1fr) !important; }
          }
        `}</style>
      </div>
    </>
  );
}
