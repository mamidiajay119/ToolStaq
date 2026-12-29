import type { Metadata } from 'next';
import { ShieldCheck, Zap, Sparkles } from 'lucide-react';
import NewsletterForm from '@/components/news/NewsletterForm';

export const metadata: Metadata = {
  title: 'Subscribe to the toolstaq Newsletter — Stay Ahead on AI',
  description: 'Get weekly breakdowns of top AI tools, new model releases, and practical workflow recipes delivered straight to your inbox.',
};

export default function NewsletterPage() {
  return (
    <>
      <style>{`
        .newsletter-hero-wrapper {
          position: relative;
          width: 100%;
          padding: 1.25rem 0 2rem;
        }

        .newsletter-hero-inner {
          position: relative;
          padding: 4.5rem 0 3.75rem;
          overflow: visible;
        }
        @media (max-width: 640px) {
          .newsletter-hero-inner {
            padding: 2.75rem 0 2.5rem;
          }
        }

        .newsletter-bg-clip {
          position: absolute;
          inset: -24px -24px 0;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }

        .newsletter-bg-glow {
          display: none;
        }
        [data-theme='dark'] .newsletter-bg-glow {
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

        .newsletter-hero-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          max-width: 820px;
          margin: 0 auto;
        }

        .newsletter-hero-heading {
          font-size: 2.5rem;
          font-weight: 500;
          line-height: 1.12;
          letter-spacing: -0.04em;
          color: var(--text-primary);
          margin: 0 0 1.25rem 0;
        }
        @media (min-width: 640px) {
          .newsletter-hero-heading {
            font-size: 3.4rem;
          }
        }
        @media (min-width: 1024px) {
          .newsletter-hero-heading {
            font-size: 3.85rem;
          }
        }

        .newsletter-title-highlight {
          background: linear-gradient(135deg, #18181b 0%, #52525b 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        [data-theme='dark'] .newsletter-title-highlight {
          background: linear-gradient(135deg, #ffffff 0%, #a1a1aa 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .newsletter-hero-sub {
          font-size: 1.02rem;
          line-height: 1.65;
          color: var(--text-secondary);
          max-width: 600px;
          margin: 0 0 2rem 0;
          letter-spacing: -0.01em;
        }
        @media (min-width: 640px) {
          .newsletter-hero-sub {
            font-size: 1.1rem;
          }
        }

        .newsletter-form-slot {
          width: 100%;
          max-width: 480px;
          margin: 0 auto;
        }

        .newsletter-trust-note {
          margin: 0.85rem 0 2.25rem 0;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .newsletter-facts-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          width: 100%;
          max-width: 540px;
          margin: 0 auto;
        }
        @media (max-width: 480px) {
          .newsletter-facts-grid {
            grid-template-columns: 1fr;
            max-width: 300px;
          }
        }

        .newsletter-fact-card {
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          border-radius: 14px;
          padding: 1rem 0.75rem;
          text-align: center;
          box-shadow: var(--shadow-card);
        }

        .newsletter-fact-value {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--text-primary);
          letter-spacing: -0.025em;
          line-height: 1.25;
        }

        .newsletter-fact-label {
          font-size: 0.78rem;
          color: var(--text-muted);
          margin-top: 3px;
        }

        .benefit-card {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 1.5rem;
          border-radius: 16px;
          background: var(--bg-card);
          border: var(--border-width, 1px) solid var(--border-subtle);
          box-shadow: var(--shadow-card);
          transition: transform 150ms ease, border-color 150ms ease;
        }
        .benefit-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }

        .benefit-icon-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: var(--bg-secondary);
          color: var(--accent-primary);
          border: var(--border-width, 1px) solid var(--border-subtle);
        }
      `}</style>

      {/* Open-Canvas Centered Hero (Matching Homepage Hero) */}
      <section className="newsletter-hero-wrapper">
        <div className="container-xl" style={{ position: 'relative', zIndex: 1 }}>
          <div className="newsletter-hero-inner">
            <div className="newsletter-bg-clip">
              <div className="newsletter-bg-glow" />
            </div>

            <div className="newsletter-hero-content">
              <h1 className="newsletter-hero-heading">
                Stay ahead on AI <br />
                <span className="newsletter-title-highlight">without the noise</span>
              </h1>

              <p className="newsletter-hero-sub">
                Get a weekly curated briefing of the most important AI tools, model releases, and practical workflow recipes delivered straight to your inbox.
              </p>

              <div className="newsletter-form-slot">
                <NewsletterForm />
              </div>

              <p className="newsletter-trust-note">
                No spam. Unsubscribe in 1 click anytime.
              </p>

              <div className="newsletter-facts-grid">
                <div className="newsletter-fact-card">
                  <div className="newsletter-fact-value">Weekly</div>
                  <div className="newsletter-fact-label">every Monday</div>
                </div>
                <div className="newsletter-fact-card">
                  <div className="newsletter-fact-value">5 min</div>
                  <div className="newsletter-fact-label">per issue</div>
                </div>
                <div className="newsletter-fact-card">
                  <div className="newsletter-fact-value">$0</div>
                  <div className="newsletter-fact-label">free forever</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What Lands in Your Inbox */}
      <section className="container-xl" style={{ paddingTop: '1.5rem', paddingBottom: '6rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 500, letterSpacing: '-0.035em', margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
            What lands in your inbox
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: '0 auto', maxWidth: '540px', lineHeight: 1.6 }}>
            Every Monday briefing distills the week&apos;s highest-signal AI releases and verified tools so you don&apos;t have to doom-scroll.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.25rem',
        }}>
          {[
            {
              icon: <Zap size={20} aria-hidden="true" />,
              title: 'Weekly AI Recap',
              desc: 'A curated, 5-minute summary of the major model launches, benchmarks, and regulation news from the past 7 days.',
            },
            {
              icon: <Sparkles size={20} aria-hidden="true" />,
              title: 'Curated Tool Spotlights',
              desc: 'Discover high-signal, fully verified AI coding, writing, and automation tools handpicked from the toolstaq directory.',
            },
            {
              icon: <ShieldCheck size={20} aria-hidden="true" />,
              title: 'Privacy Guaranteed',
              desc: 'Your email address is strictly encrypted and never shared. No spam, no advertisements, unsubscribe whenever you like.',
            },
          ].map((benefit, i) => (
            <div key={i} className="benefit-card">
              <div className="benefit-icon-wrapper">
                {benefit.icon}
              </div>
              <div>
                <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  {benefit.title}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                  {benefit.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
