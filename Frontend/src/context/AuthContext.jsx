import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, TOKEN_KEY, unwrap } from '../api/client.js';

const AuthContext = createContext(null);

export const isStudent = (user) => Boolean(user?.roles?.includes('student'));
export const homePath = (user) => (isStudent(user) ? '/student' : '/dashboard');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [offline, setOffline] = useState(false);

  const clearSession = useCallback(() => { localStorage.removeItem(TOKEN_KEY); setUser(null); }, []);
  const saveSession = useCallback((payload) => { localStorage.setItem(TOKEN_KEY, payload.access_token); setUser(payload.user); return payload.user; }, []);

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) { setLoading(false); return; }
    setLoading(true);
    // A 401 clears the session through the event below; a lost connection must not.
    try { setUser(unwrap(await api.get('/auth/me'))); setOffline(false); }
    catch (error) { setOffline(error.response?.status !== 401); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refreshMe(); }, [refreshMe]);
  useEffect(() => {
    window.addEventListener('app:session-expired', clearSession);
    return () => window.removeEventListener('app:session-expired', clearSession);
  }, [clearSession]);

  const login = useCallback(async (username, password) => saveSession(unwrap(await api.post('/auth/login', { username, password }))), [saveSession]);
  const logout = useCallback(() => {
    // Sign out on this screen at once, so a slow server cannot invite more clicks.
    const token = localStorage.getItem(TOKEN_KEY);
    clearSession();
    if (token) api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }, [clearSession]);

  const value = useMemo(() => ({ user, loading, offline, refreshMe, login, logout, saveSession }),
    [user, loading, offline, refreshMe, login, logout, saveSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
