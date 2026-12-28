'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Read the current data-theme attribute set by the inline script in layout.tsx
    const current = document.documentElement.getAttribute('data-theme') as 'dark' | 'light';
    setThemeState(current === 'light' ? 'light' : 'dark');
    setMounted(true);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch {}
    setThemeState(next);
  };

  if (!mounted) {
    return <div aria-hidden="true" style={{ width: 44, height: 44 }} />;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-ghost"
      style={{ padding: '8px', minWidth: '44px', minHeight: '44px', justifyContent: 'center' }}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
