'use client';

import { useState, useMemo } from 'react';

interface ToolLogoProps {
  url: string;
  icon: string;             // emoji fallback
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
      // 1. Google Favicon Service (sz=128 retina)
      sources.push(`https://www.google.com/s2/favicons?sz=128&domain=${domain}`);
      // 2. DuckDuckGo Favicon Service
      sources.push(`https://icons.duckduckgo.com/ip3/${domain}.ico`);
      // 3. Icon Horse CDN
      sources.push(`https://icon.horse/icon/${domain}`);
      // 4. Favicon.im CDN
      sources.push(`https://a.favicon.im/${domain}`);
    }
  } catch {
    // Ignore URL parse errors
  }
  return sources;
}

export default function ToolLogo({
  url,
  icon,
  favicon_url,
  size = 42,
  borderRadius = size >= 64 ? 16 : 10,
  className = '',
}: ToolLogoProps) {
  const sources = useMemo(() => getFaviconSources(url, favicon_url), [url, favicon_url]);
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
    // If CDN returns 1x1 empty pixel or corrupt image, treat as error and try next source
    if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
      handleError();
    } else {
      setLoaded(true);
    }
  };

  const containerStyle: React.CSSProperties = {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: `${borderRadius}px`,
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

  const emojiStyle: React.CSSProperties = {
    fontSize: size >= 64 ? '2rem' : size >= 40 ? '1.25rem' : '0.95rem',
    lineHeight: 1,
    userSelect: 'none',
  };

  if (failed || !src) {
    return (
      <div style={containerStyle} className={className}>
        <span style={emojiStyle}>{icon || '⚡'}</span>
      </div>
    );
  }

  return (
    <div style={containerStyle} className={className}>
      {/* Fallback Emoji/Icon shown while image is loading */}
      {!loaded && (
        <span
          style={{
            ...emojiStyle,
            position: 'absolute',
            opacity: 0.5,
            zIndex: 0,
          }}
        >
          {icon || '⚡'}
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
          padding: size >= 40 ? '4px' : '2px',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.2s ease-in-out',
          position: 'relative',
          zIndex: 1,
        }}
      />
    </div>
  );
}
