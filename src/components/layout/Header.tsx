'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Newspaper,
  MessageSquare,
  LayoutGrid,
  Scale,
  PlusCircle,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const TOOLS_SUB_LINKS = [
  {
    href: '/tools',
    label: 'Browse Tools',
    description: 'Explore 2,700+ curated AI tools & models',
    icon: LayoutGrid,
  },
  {
    href: '/compare',
    label: 'Compare',
    description: 'Side-by-side pricing, features & specs',
    icon: Scale,
  },
  {
    href: '/submit',
    label: 'Submit Tool',
    description: 'Add your AI product to the directory',
    icon: PlusCircle,
  },
];

const NEWS_SUB_LINKS = [
  {
    href: '/news',
    label: 'AI News',
    description: 'Curated daily AI news & breakthroughs',
    icon: Newspaper,
  },
  {
    href: '/discussions',
    label: 'HN Discussions',
    description: 'Top & latest AI threads on Hacker News',
    icon: MessageSquare,
  },
];

const NAV_LINKS = [
  { href: '/tools', label: 'Tools', dropdownKey: 'tools' as const, subLinks: TOOLS_SUB_LINKS },
  { href: '/categories', label: 'Categories' },
  { href: '/providers', label: 'Providers' },
  { href: '/news', label: 'News', dropdownKey: 'news' as const, subLinks: NEWS_SUB_LINKS },
];

export default function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'tools' | 'news' | null>(null);
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen && !openDropdown) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setOpenDropdown(null);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (!openDropdown) return;
      const activeEl = dropdownRefs.current[openDropdown];
      if (activeEl && !activeEl.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [menuOpen, openDropdown]);

  useEffect(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
  }, [pathname]);

  return (
    <header
      style={{
        position: 'fixed',
        top: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: '1400px',
        padding: '0 1.5rem',
        zIndex: 100,
        transition: 'all 200ms ease',
      }}
    >
      {/* Full-Width Floating Rounded Square Bar */}
      <div
        className="floating-header-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '56px',
          padding: '0 24px',
          borderRadius: '16px',
          background: scrolled ? 'var(--header-bg-scrolled)' : 'var(--header-bg)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--header-border)',
          boxShadow: scrolled ? 'var(--header-shadow-scrolled)' : 'var(--header-shadow)',
          transition: 'all 200ms ease',
          position: 'relative',
        }}
      >
        {/* Left: Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <img
            src="/logo.png"
            alt="toolstaq logo"
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              objectFit: 'contain',
            }}
          />
          <span className="brand-text" style={{ fontSize: '1.2rem' }}>
            toolstaq
          </span>
        </Link>

        {/* Center: Nav Links */}
        <nav className="center-nav hidden-mobile" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            if (item.dropdownKey && item.subLinks) {
              const key = item.dropdownKey;
              const isOpen = openDropdown === key;
              const isGroupActive = item.subLinks.some(
                (sub) => pathname === sub.href || pathname.startsWith(`${sub.href}/`)
              );

              return (
                <div
                  key={item.href}
                  ref={(el) => {
                    dropdownRefs.current[key] = el;
                  }}
                  className="nav-dropdown-wrapper"
                  onMouseEnter={() => setOpenDropdown(key)}
                  onMouseLeave={() => setOpenDropdown((prev) => (prev === key ? null : prev))}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => setOpenDropdown((prev) => (prev === key ? null : key))}
                    className={`header-nav-link${isGroupActive ? ' active' : ''}`}
                    style={{ border: 'none', cursor: 'pointer', gap: '4px' }}
                  >
                    {item.label}
                    <ChevronDown
                      size={13}
                      strokeWidth={2.25}
                      aria-hidden="true"
                      style={{
                        opacity: 0.75,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 150ms ease',
                      }}
                    />
                  </button>

                  {isOpen && (
                    <div className="nav-dropdown-menu" role="menu">
                      {item.subLinks.map((sub) => {
                        const Icon = sub.icon;
                        const isSubActive =
                          pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            role="menuitem"
                            className={`nav-dropdown-item${isSubActive ? ' active' : ''}`}
                            onClick={() => setOpenDropdown(null)}
                          >
                            <span className="nav-dropdown-icon">
                              <Icon size={15} />
                            </span>
                            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <span style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                                {sub.label}
                              </span>
                              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                                {sub.description}
                              </span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`) ||
              (item.href === '/categories' && pathname.startsWith('/category/'));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`header-nav-link${isActive ? ' active' : ''}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="header-actions hidden-mobile">
          <ThemeToggle />
          <Link href="/newsletter" className="btn-anim-beam">
            <span className="btn-anim-beam-inner">
              Subscribe <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
            </span>
          </Link>
        </div>

        {/* Mobile: Theme Toggle + Hamburger */}
        <div className="show-mobile" style={{ alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="btn-ghost"
            style={{ padding: '8px', borderRadius: '10px', minWidth: '44px', minHeight: '44px', justifyContent: 'center' }}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {menuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          style={{
            marginTop: '8px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: '1rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
            backdropFilter: 'blur(16px)',
          }}
        >
          {NAV_LINKS.map((item) => {
            if (item.subLinks) {
              return (
                <div key={item.href} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {item.subLinks.map((sub) => {
                    const isSubActive =
                      pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        aria-current={isSubActive ? 'page' : undefined}
                        className={`header-nav-link mobile${isSubActive ? ' active' : ''}`}
                        onClick={() => setMenuOpen(false)}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              );
            }

            const isActive =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`) ||
              (item.href === '/categories' && pathname.startsWith('/category/'));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`header-nav-link mobile${isActive ? ' active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          <Link href="/newsletter" className="btn-primary" onClick={() => setMenuOpen(false)} style={{ justifyContent: 'center', marginTop: '6px', gap: '4px', borderRadius: '99px' }}>
            Subscribe <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </nav>
      )}

      <style>{`
        :root {
          --header-bg: rgba(255, 255, 255, 0.82);
          --header-bg-scrolled: rgba(255, 255, 255, 0.94);
          --header-border: var(--border-subtle);
          --header-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
          --header-shadow-scrolled: 0 8px 28px rgba(0, 0, 0, 0.08);
        }
        [data-theme='dark'] {
          --header-bg: rgba(22, 22, 24, 0.82);
          --header-bg-scrolled: rgba(22, 22, 24, 0.94);
          --header-border: var(--border-subtle);
          --header-shadow: 0 4px 20px rgba(0, 0, 0, 0.24);
          --header-shadow-scrolled: 0 8px 30px rgba(0, 0, 0, 0.42);
        }
        .center-nav {
          display: flex;
          align-items: center;
          gap: 6px;
          position: absolute;
          left: 50%;
          transform: translateX(-50%);
        }
        .header-nav-link {
          display: inline-flex;
          align-items: center;
          padding: 6px 12px;
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: transparent;
          border-radius: 8px;
          text-decoration: none;
          transition: color 150ms ease;
          white-space: nowrap;
        }
        .header-nav-link:hover {
          color: var(--text-primary);
        }
        .header-nav-link.active,
        .header-nav-link.active:hover {
          color: var(--text-primary);
          font-weight: 600;
        }
        .header-nav-link.mobile {
          justify-content: flex-start;
          padding: 8px 4px;
        }
        .nav-dropdown-wrapper {
          position: relative;
          display: inline-flex;
          align-items: center;
        }
        .nav-dropdown-menu {
          position: absolute;
          top: calc(100% + 10px);
          left: 50%;
          transform: translateX(-50%);
          width: 268px;
          padding: 8px;
          border-radius: 14px;
          background: var(--bg-card);
          border: 1px solid var(--border-subtle);
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
          display: flex;
          flex-direction: column;
          gap: 4px;
          z-index: 120;
        }
        .nav-dropdown-menu::before {
          content: '';
          position: absolute;
          top: -12px;
          left: 0;
          right: 0;
          height: 12px;
        }
        .nav-dropdown-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 10px 11px;
          border-radius: 10px;
          text-decoration: none;
          transition: background 150ms ease;
        }
        .nav-dropdown-item:hover,
        .nav-dropdown-item.active {
          background: var(--bg-secondary);
        }
        .nav-dropdown-icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-subtle);
          color: var(--text-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 1px;
        }
        @media (max-width: 900px) {
          .center-nav {
            position: static;
            transform: none;
            flex: 1;
            justify-content: center;
          }
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        @media (max-width: 768px) {
          .hidden-mobile { display: none; }
          .show-mobile { display: flex; }
        }
        @media (min-width: 769px) {
          .show-mobile { display: none; }
        }
      `}</style>
    </header>
  );
}
