import type { Metadata } from 'next';
import Link from 'next/link';
import { Cookie } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Understand how toolstaq uses cookies and local storage to keep your site preferences active.',
};

export default function CookiePolicyPage() {
  return (
    <>
      <style>{`
        /* ── Canvas-First Hero ── */
        .cookie-hero-canvas {
          padding: 1rem 0 2rem;
          border-bottom: 1px solid var(--border-subtle);
        }
        @media (max-width: 640px) {
          .cookie-hero-canvas { padding: 0.75rem 0 1.5rem; }
        }

        .cookie-hero-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 0.75rem;
        }

        .cookie-monochrome-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-primary);
          flex-shrink: 0;
        }

        .cookie-hero-heading {
          font-size: 1.75rem;
          font-weight: 400;
          line-height: 1.2;
          letter-spacing: -0.03em;
          color: var(--text-primary);
          margin: 0;
        }
        @media (min-width: 640px) {
          .cookie-hero-heading { font-size: 2rem; }
        }

        .cookie-hero-sub {
          font-size: 0.95rem;
          line-height: 1.65;
          color: var(--text-secondary);
          margin: 0;
        }

        /* ── Content Area ── */
        .policy-container {
          width: 100%;
          padding: 2.25rem 0 5rem 0;
          color: var(--text-primary);
          line-height: 1.8;
          font-size: 0.95rem;
        }
        .policy-container h2 {
          font-size: 1.2rem;
          font-weight: 400;
          margin-top: 2.5rem;
          margin-bottom: 0.75rem;
          letter-spacing: -0.02em;
        }
        .policy-container p {
          margin-bottom: 1.25rem;
          color: var(--text-secondary);
        }
        .policy-container ul {
          margin-bottom: 1.5rem;
          padding-left: 1.25rem;
          color: var(--text-secondary);
        }
        .policy-container li {
          margin-bottom: 0.5rem;
        }
        .policy-link {
          color: var(--accent-primary);
          text-decoration: none;
          font-weight: 500;
          transition: opacity 150ms ease;
        }
        .policy-link:hover {
          opacity: 0.8;
          text-decoration: none;
        }
      `}</style>

      {/* Canvas-First Hero */}
      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '1rem' }}>
        <div className="cookie-hero-canvas">
          <div className="cookie-hero-title-row">
            <div className="cookie-monochrome-icon">
              <Cookie size={20} />
            </div>
            <h1 className="cookie-hero-heading">
              Cookie Policy
            </h1>
          </div>

          <p className="cookie-hero-sub">
            Learn how <span className="brand-text">toolstaq</span> uses cookies and local browser storage to save your theme preferences and optimize browsing performance.
          </p>
        </div>

        <div className="policy-container">
          <p>
            <span className="brand-text">toolstaq</span> uses cookies, local browser storage, and similar tracking tokens to enhance your navigation experience, save theme configurations, and analyze anonymous site traffic. This Cookie Policy explains what these trackers are and how we deploy them.
          </p>

          <h2>1. What Are Cookies?</h2>
          <p>
            Cookies are small text files stored on your computer or mobile device when you visit a website. They allow the site to remember your actions and preferences (such as dark/light mode preference, filter states, and active session settings) over a period of time.
          </p>

          <h2>2. Cookies We Use</h2>
          <p>
            We restrict tracker usage to essential functionality:
          </p>
          <ul>
            <li><strong>Essential &amp; Preference Cookies:</strong> Used to save your active theme selection (Light vs Dark mode) and local filter choices across directory sessions.</li>
            <li><strong>Performance &amp; Analytics:</strong> Anonymous, privacy-friendly analytics cookies used to measure aggregate visitor counts and popular tool categories.</li>
          </ul>

          <h2>3. Managing Your Preferences</h2>
          <p>
            You can control or clear cookies at any time through your browser settings. Please note that disabling essential local storage may reset your light/dark theme preference to default.
          </p>

          <h2>4. Contact Us</h2>
          <p>
            If you have questions regarding our cookie practices, please contact us via our <Link href="/contact" className="policy-link">Contact Page</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
