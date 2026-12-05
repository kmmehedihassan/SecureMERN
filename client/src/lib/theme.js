import { useCallback, useEffect, useState } from 'react';

const media = () => window.matchMedia('(prefers-color-scheme: dark)');
function read() {
  try { return localStorage.getItem('theme') || 'system'; } catch { return 'system'; }
}
function apply(theme) {
  const dark = theme === 'dark' || (theme === 'system' && media().matches);
  document.documentElement.classList.toggle('dark', dark);
}

/** 'system' | 'light' | 'dark', persisted per browser. */
export function useTheme() {
  const [theme, setThemeState] = useState(read);

  useEffect(() => {
    apply(theme);
    if (theme !== 'system') return undefined;
    const mq = media();
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = useCallback((next) => {
    try {
      if (next === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', next);
    } catch { /* ignore */ }
    setThemeState(next);
  }, []);

  return [theme, setTheme];
}
