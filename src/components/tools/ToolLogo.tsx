'use client';

import { useState, useMemo } from 'react';
import { Globe } from 'lucide-react';

interface ToolLogoProps {
  url: string;
  icon?: string;            // kept optional for backwards compatibility
  favicon_url?: string;     // pre-scraped URL from data pipeline
  size?: number;
  borderRadius?: number;
  className?: string;
}

function getFaviconSources(url: string, favicon_url?: string): string[] {
  const sources: string[] = [];
  if (favicon_url) {
    sources.push(favicon_url);
  }
  try {
    const { hostname } = new URL(url);
    const domain = hostname.replace(/^www\./, '');
    if (domain) {
      sources.push(`https://www.google.com/s2/favicons?sz=128&domain=${domain}`);
      sources.push(`https://icons.duckduckgo.com/ip3/${domain}.ico`);
      sources.push(`https://icon.horse/icon/${domain}`);
      sources.push(`https://a.favicon.im/${domain}`);
    }
  } catch {
    // Ignore URL parse errors
  }
  return sources;
}

function getMonogram(url: string): string | null {
  try {
    const { hostname } = new URL(url);
    const clean = hostname.replace(/^www\./, '');
    const firstChar = clean.charAt(0).toUpperCase();
    if (/[A-Z0-9]/.test(firstChar)) return firstChar;
  } catch {
    // Ignore URL parse errors
  }
  return null;
}

export default function ToolLogo({
  url,
  favicon_url,
  size = 42,
  borderRadius = Math.round(size * 0.25),
  className = '',
}: ToolLogoProps) {
  const sources = useMemo(() => getFaviconSources(url, favicon_url), [url, favicon_url]);
  const monogram = useMemo(() => getMonogram(url), [url]);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const src = sources[sourceIndex];

  const handleError = () => {
    if (sourceIndex + 1 < sources.length) {
      setSourceIndex((prev) => prev + 1);
    } else {
      setFailed(true);
    }
  };

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const img = e.currentTarget;
    if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
      handleError();
    } else {
      setLoaded(true);
    }
  };

  const pad = size >= 40 ? 4 : 2;
  const innerRadius = Math.max(4, borderRadius - pad);

  const containerStyle: React.CSSProperties = {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: `${borderRadius}px`,
    padding: `${pad}px`,
    flexShrink: 0,
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-subtle)',
    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  };

  const fallbackContent = monogram ? (
    <span
      aria-hidden="true"
      style={{
        fontSize: size >= 64 ? '1.5rem' : size >= 40 ? '1rem' : '0.825rem',
        fontWeight: 600,
        color: 'var(--text-secondary)',
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      {monogram}
    </span>
  ) : (
    <Globe
      size={Math.round(size * 0.45)}
      aria-hidden="true"
      style={{ color: 'var(--text-secondary)' }}
    />
  );

  if (failed || !src) {
    return (
      <div style={containerStyle} className={className}>
        {fallbackContent}
      </div>
    );
  }

  return (
    <div style={containerStyle} className={className}>
      {!loaded && (
        <span
          style={{
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.65,
            zIndex: 0,
          }}
        >
          {fallbackContent}
        </span>
      )}
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        onLoad={handleLoad}
        onError={handleError}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          borderRadius: `${innerRadius}px`,
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.2s ease-in-out',
          position: 'relative',
          zIndex: 1,
        }}
      />
    </div>
  );
}
