import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Understand the terms, guidelines, and user agreement for using the toolstaq AI directory.',
};

export default function TermsPage() {
  return (
    <>
      <style>{`
        /* ── Canvas-First Hero ── */
        .terms-hero-canvas {
          padding: 1rem 0 2rem;
          border-bottom: 1px solid var(--border-subtle);
        }
        @media (max-width: 640px) {
          .terms-hero-canvas { padding: 0.75rem 0 1.5rem; }
        }

        .terms-hero-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 0.75rem;
        }

        .terms-monochrome-icon {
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

        .terms-hero-heading {
          font-size: 1.75rem;
          font-weight: 400;
          line-height: 1.2;
          letter-spacing: -0.03em;
          color: var(--text-primary);
          margin: 0;
        }
        @media (min-width: 640px) {
          .terms-hero-heading { font-size: 2rem; }
        }

        .terms-hero-sub {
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
        <div className="terms-hero-canvas">
          <div className="terms-hero-title-row">
            <div className="terms-monochrome-icon">
              <FileText size={20} />
            </div>
            <h1 className="terms-hero-heading">
              Terms of Service
            </h1>
          </div>

          <p className="terms-hero-sub">
            Please read these guidelines and user agreements carefully before exploring or submitting software to the <span className="brand-text">toolstaq</span> AI directory index.
          </p>
        </div>

        <div className="policy-container">
          <p>
            Welcome to <span className="brand-text">toolstaq</span> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). By accessing or using our website, services, and directory index (collectively, the &quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Service.
          </p>

          <h2>1. Description of Service</h2>
          <p>
            <span className="brand-text">toolstaq</span> is a curated directory database cataloging artificial intelligence (AI) tools, applications, libraries, and frameworks. We provide descriptions, price estimations, categorizations, and comparison tools to help users discover software.
          </p>
          <p>
            Please note that <span className="brand-text">toolstaq</span> does not own, run, sell, or manage any of the third-party software products listed in the directory. We act purely as an informational index.
          </p>

          <h2>2. Third-Party Websites &amp; Services</h2>
          <p>
            Our Service contains outgoing links to external websites, apps, and platforms operated by third parties. 
          </p>
          <ul>
            <li>We have no control over the content, terms of service, privacy policies, safety, or pricing models of third-party products.</li>
            <li>We do not warrant, endorse, or guarantee the accuracy, completeness, or safety of any external services.</li>
            <li>Any transaction, subscription, or registration you perform on an external website is strictly between you and that third-party provider. <span className="brand-text">toolstaq</span> assumes no liability whatsoever for any damage, loss, or transaction failure resulting from your use of external software.</li>
          </ul>
          <p>
            Certain pages on <span className="brand-text">toolstaq</span> use YouTube API Services to surface and embed public tutorial and review videos. By using these features, you agree to be bound by the{' '}
            <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="policy-link">
              YouTube Terms of Service
            </a>.
          </p>

          <h2>3. User Submissions</h2>
          <p>
            Users may submit AI tools for inclusion in our directory. By submitting a tool, you represent that all information provided is accurate and does not violate any copyright, trademark, or third-party right. We reserve the right to edit, decline, or remove any submission at our sole discretion.
          </p>

          <h2>4. Intellectual Property</h2>
          <p>
            All branding, design assets, directory structures, code, and editorial text created by <span className="brand-text">toolstaq</span> are the property of <span className="brand-text">toolstaq</span>. Third-party brand names, logos, and trademarks displayed in our directory belong to their respective owners.
          </p>

          <h2>5. Disclaimer of Warranties</h2>
          <p>
            The Service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without warranties of any kind. We do not guarantee uninterrupted access, error-free operation, or absolute accuracy of listed tools.
          </p>

          <h2>6. Contact &amp; Questions</h2>
          <p>
            If you have any questions regarding these Terms of Service, please reach out via our <Link href="/contact" className="policy-link">Contact Page</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
