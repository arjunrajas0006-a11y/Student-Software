import { useCallback, useState } from 'react';

const KEY = 'student-software-theme';

/** Light or dark. index.html applies the saved choice before the first paint. */
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const toggle = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch { /* Private windows may refuse storage. */ }
    setTheme(next);
  }, []);
  return [theme, toggle];
}
