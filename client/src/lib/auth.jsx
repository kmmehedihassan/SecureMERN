import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, refreshSession, setAccessToken, setSessionLostHandler } from './api';
import { useToast } from './toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: 'loading' while we try to restore a session from the refresh cookie.
  const [state, setState] = useState({ status: 'loading', user: null });
  const [features, setFeatures] = useState({ passwordReset: false, emailAlerts: false });
  const toast = useToast();

  const signedOut = useCallback(() => {
    setAccessToken(null);
    setState({ status: 'anonymous', user: null });
  }, []);

  const completeLogin = useCallback((data) => {
    setAccessToken(data.accessToken);
    setState({ status: 'authenticated', user: data.user });
  }, []);

  useEffect(() => {
    setSessionLostHandler(() => {
      signedOut();
      toast.warning('Your session ended. Please sign in again.');
    });
    api('/health', { auth: false }).then((h) => setFeatures(h.features || {})).catch(() => {});
    refreshSession()
      .then((data) => setState({ status: 'authenticated', user: data.user }))
      .catch(signedOut);
  }, [signedOut, toast]);

  const value = useMemo(() => ({
    ...state,
    features,
    isAuthenticated: state.status === 'authenticated',
    /** Step 1. Resolves to { mfaRequired, mfaToken } or a full session if a code was included. */
    async login(credentials) {
      const data = await api('/auth/login', { method: 'POST', body: credentials, auth: false });
      if (!data.mfaRequired) completeLogin(data);
      return data;
    },
    /** Step 2. */
    async verifyMfa(mfaToken, code) {
      const data = await api('/auth/login/mfa', { method: 'POST', body: { mfaToken, code }, auth: false });
      completeLogin(data);
      return data;
    },
    completeLogin,
    async logout() {
      try { await api('/auth/logout', { method: 'POST', auth: false }); } finally { signedOut(); }
    },
    setUser(user) { setState((s) => ({ ...s, user })); },
    signedOut,
  }), [state, features, signedOut, completeLogin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
