import { useCallback, useState } from 'react';

/** Questions a student marked to look at again. Kept on this device only. */
export function useFlags(attemptId) {
  const key = `student-software-flags-${attemptId}`;
  const [flags, setFlags] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  const toggle = useCallback((id) => setFlags((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Marks still work until the page is closed. */ }
    return next;
  }), [key]);
  const clear = useCallback(() => localStorage.removeItem(key), [key]);
  return [flags, toggle, clear];
}
