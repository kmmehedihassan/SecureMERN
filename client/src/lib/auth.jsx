import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, refreshSession, setAccessToken, setSessionLostHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: 'loading' while we try to restore a session from the refresh cookie.
  const [state, setState] = useState({ status: 'loading', user: null });
  const [features, setFeatures] = useState({ passwordReset: false });

  const signedOut = useCallback(() => {
    setAccessToken(null);
    setState({ status: 'anonymous', user: null });
  }, []);

  useEffect(() => {
    setSessionLostHandler(signedOut);
    api('/health', { auth: false }).then((h) => setFeatures(h.features || {})).catch(() => {});
    refreshSession()
      .then((data) => setState({ status: 'authenticated', user: data.user }))
      .catch(signedOut);
  }, [signedOut]);

  const value = useMemo(() => ({
    ...state,
    features,
    isAuthenticated: state.status === 'authenticated',
    async login(credentials) {
      const data = await api('/auth/login', { method: 'POST', body: credentials, auth: false });
      setAccessToken(data.accessToken);
      setState({ status: 'authenticated', user: data.user });
      return data;
    },
    async logout() {
      try { await api('/auth/logout', { method: 'POST', auth: false }); } finally { signedOut(); }
    },
    setUser(user) { setState((s) => ({ ...s, user })); },
    signedOut,
  }), [state, features, signedOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
