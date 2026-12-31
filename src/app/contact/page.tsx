'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Clock, Loader2, CheckCircle2, AlertCircle, Mail } from 'lucide-react';
import { submitContactForm } from '@/app/actions/contact';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) return;

    setIsLoading(true);
    setStatus(null);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('subject', subject);
      formData.append('message', message);

      const result = await submitContactForm(null, formData);

      if (result.success) {
        setStatus({ type: 'success', message: result.message || 'Message sent!' });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      } else {
        setStatus({ type: 'error', message: result.error || 'Failed to send message.' });
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <style>{`
        /* ── Canvas-First Hero ── */
        .contact-hero-canvas {
          padding: 1rem 0 2rem;
          border-bottom: 1px solid var(--border-subtle);
        }
        @media (max-width: 640px) {
          .contact-hero-canvas { padding: 0.75rem 0 1.5rem; }
        }

        .contact-hero-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 0.75rem;
        }

        .contact-monochrome-icon {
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

        .contact-hero-heading {
          font-size: 1.75rem;
          font-weight: 400;
          line-height: 1.2;
          letter-spacing: -0.03em;
          color: var(--text-primary);
          margin: 0;
        }
        @media (min-width: 640px) {
          .contact-hero-heading { font-size: 2rem; }
        }

        .contact-hero-sub {
          font-size: 0.95rem;
          line-height: 1.65;
          color: var(--text-secondary);
          margin: 0;
        }

        .contact-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 3rem;
          align-items: start;
        }
        @media (min-width: 900px) {
          .contact-grid {
            grid-template-columns: 1fr 340px;
          }
        }
        .contact-info-card {
          background: var(--bg-card);
          border: var(--border-width, 1px) solid var(--border-subtle);
          border-radius: 16px;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          box-shadow: var(--shadow-card);
        }
        .info-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }
        .info-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: var(--bg-secondary);
          color: var(--accent-primary);
          flex-shrink: 0;
          border: var(--border-width, 1px) solid var(--border-subtle);
        }
      `}</style>

      {/* Canvas-First Hero */}
      <div className="container-xl" style={{ paddingTop: '1.25rem', paddingBottom: '2.25rem' }}>
        <div className="contact-hero-canvas">
          <div className="contact-hero-title-row">
            <div className="contact-monochrome-icon">
              <Mail size={20} />
            </div>
            <h1 className="contact-hero-heading">
              Contact &amp; Support
            </h1>
          </div>

          <p className="contact-hero-sub">
            Have questions about listing your AI software, partnership inquiries, or directory feedback? We&apos;d love to connect.
          </p>
        </div>
      </div>

      <div className="container-xl" style={{ paddingBottom: '5rem' }}>
        <div className="contact-grid">
          
          {/* Left Column: Form on Canvas */}
          <div style={{ paddingTop: '0.25rem' }}>
            {status && status.type === 'success' ? (
              <div style={{
                textAlign: 'center',
                padding: '2rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-emerald)',
                }}>
                  <CheckCircle2 size={32} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 400, color: 'var(--text-primary)', margin: 0 }}>
                  Message Sent Successfully
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0, maxWidth: '420px' }}>
                  {status.message}
                </p>
                <button
                  onClick={() => setStatus(null)}
                  className="btn-secondary"
                  style={{ marginTop: '1rem', padding: '10px 20px', borderRadius: '12px' }}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', maxWidth: '580px' }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 400, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                  Send us a Message
                </h2>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label htmlFor="contact-name" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Your Name</label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      autoComplete="name"
                      disabled={isLoading}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Name"
                      className="contact-input"
                    />
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label htmlFor="contact-email" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Your Email</label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      autoComplete="email"
                      disabled={isLoading}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="contact-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label htmlFor="contact-subject" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Subject</label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    disabled={isLoading}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Sponsorship Inquiry, Bug Report, etc."
                    className="contact-input"
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label htmlFor="contact-message" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Message</label>
                  <textarea
                    id="contact-message"
                    required
                    disabled={isLoading}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your inquiry in detail..."
                    className="contact-input"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                {status && status.type === 'error' && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.85rem',
                    color: 'var(--accent-rose)',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.05)',
                    border: 'var(--border-width, 1px) solid rgba(239, 68, 68, 0.15)',
                  }}>
                    <AlertCircle size={16} />
                    <span>{status.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    alignSelf: 'flex-start',
                    gap: '6px',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                  }}
                >
                  {isLoading ? (
                    <>
                      Sending message <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                    </>
                  ) : (
                    <>
                      Send message <ChevronRight size={15} strokeWidth={2.5} style={{ opacity: 0.85 }} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Sidebar with Outside Section Headers */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <div>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.75rem', paddingLeft: '2px', marginTop: 0 }}>
                Contact Info
              </h3>
              <div className="contact-info-card">
                {/* Direct Support Email */}
                <div className="info-item">
                  <div className="info-icon">
                    <Mail size={16} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.825rem', fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 2px 0' }}>Direct Support Email</h4>
                    <a href="mailto:contactus@toolstaq.com" style={{ fontSize: '0.825rem', color: 'var(--accent-primary)', fontWeight: 500, textDecoration: 'underline', lineHeight: 1.4 }}>
                      contactus@toolstaq.com
                    </a>
                  </div>
                </div>

                {/* Response Time Item */}
                <div className="info-item">
                  <div className="info-icon">
                    <Clock size={16} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.825rem', fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 2px 0' }}>Response Time</h4>
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                      We usually respond to all inquiries within 24-48 business hours.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* List Your Tool CTA */}
            <div>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.75rem', paddingLeft: '2px', marginTop: 0 }}>
                List Your AI Tool
              </h3>
              <div style={{
                background: 'var(--bg-card)',
                border: 'var(--border-width, 1px) solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: 'var(--shadow-card)',
              }}>
                <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                  Are you an AI builder? Submit your tool to our hand-curated directory and put it in front of thousands of creators.
                </p>
                <Link
                  href="/submit"
                  className="btn-secondary"
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    fontWeight: 500,
                    textAlign: 'center',
                    justifyContent: 'center',
                    marginTop: '2px',
                  }}
                >
                  Expedite Submission
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
