import React, { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { api } from './api';
import { clearApiCache } from './cache';

const AuthCtx = createContext(null);

function extractImpersonateToken() {
  if (typeof window === 'undefined') return null;
  const m = /impersonate_token=([a-f0-9]+)/.exec(window.location.hash || '');
  return m ? m[1] : null;
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [initialImpersonate] = useState(() => extractImpersonateToken());
  const [impersonating, setImpersonating] = useState(() => Boolean(initialImpersonate));
  const [user, setUser] = useState(() => {
    if (initialImpersonate) return null;
    try {
      const cached = JSON.parse(localStorage.getItem('medistock_user'));
      if (cached?.id) {
        Sentry.setUser({ id: String(cached.id), username: cached.username });
      }
      return cached;
    } catch {
      return null;
    }
  });

  // Keep Sentry user context in sync with user state
  useEffect(() => {
    if (user?.id) {
      Sentry.setUser({ id: String(user.id), username: user.username });
    } else {
      Sentry.setUser(null);
    }
  }, [user]);

  // Keep the cached user fresh when signed in normally
  useEffect(() => {
    if (initialImpersonate || !localStorage.getItem('medistock_token')) return;
    api('/api/auth/me')
      .then((u) => {
        localStorage.setItem('medistock_user', JSON.stringify(u));
        if (u?.id) {
          Sentry.setUser({ id: String(u.id), username: u.username });
        }
        setUser(u);
      })
      .catch(() => { /* 401 handling lives inside api() */ });
  }, [initialImpersonate]);

  // Founder impersonation: the CRM opens /dashboard#impersonate_token=<session>.
  // Clear prior store cache, swap token cleanly, hydrate session, and enter dashboard.
  useEffect(() => {
    const token = initialImpersonate || extractImpersonateToken();
    if (!token) return;

    setImpersonating(true);
    clearApiCache();
    localStorage.removeItem('medistock_user');
    localStorage.setItem('medistock_token', token);
    history.replaceState(null, '', window.location.pathname + window.location.search);

    api('/api/auth/me')
      .then((u) => {
        localStorage.setItem('medistock_user', JSON.stringify(u));
        if (u?.id) {
          Sentry.setUser({ id: String(u.id), username: u.username });
        }
        setUser(u);
        setImpersonating(false);
        if (location.pathname === '/' || location.pathname === '/login') {
          navigate('/dashboard', { replace: true });
        }
      })
      .catch(() => {
        localStorage.removeItem('medistock_token');
        setImpersonating(false);
      });
  }, [initialImpersonate, location.pathname, navigate]);

  const login = (token, user) => {
    clearApiCache();
    localStorage.setItem('medistock_token', token);
    localStorage.setItem('medistock_user', JSON.stringify(user));
    if (user?.id) {
      Sentry.setUser({ id: String(user.id), username: user.username });
    }
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('medistock_token');
    localStorage.removeItem('medistock_user');
    clearApiCache();
    Sentry.setUser(null);
    setUser(null);
  };

  return <AuthCtx.Provider value={{ user, login, logout, impersonating }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

export function RequireAuth() {
  const { user, impersonating } = useAuth();
  if (impersonating) return null;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
