import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, setAuthToken } from './api';
import { getItem, removeItem, setItem } from './storage';
import type { Role, User } from './types';

const TOKEN_KEY = 'nookwise.token';

type AuthState = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: { name: string; email: string; password: string; role: Role }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await getItem(TOKEN_KEY);
        if (!stored) return;
        setAuthToken(stored);
        const { user: me } = await api.me();
        if (!cancelled) {
          setToken(stored);
          setUser(me);
        }
      } catch {
        setAuthToken(null);
        await removeItem(TOKEN_KEY).catch(() => {});
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback(async (t: string, u: User) => {
    setAuthToken(t);
    await setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login({ email: email.trim().toLowerCase(), password });
      await applySession(res.token, res.user);
    },
    [applySession],
  );

  const signup = useCallback(
    async (input: { name: string; email: string; password: string; role: Role }) => {
      const res = await api.signup({ ...input, name: input.name.trim(), email: input.email.trim().toLowerCase() });
      await applySession(res.token, res.user);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    setAuthToken(null);
    await removeItem(TOKEN_KEY).catch(() => {});
    setToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const { user: me } = await api.me();
    setUser(me);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, signup, logout, setUser, refresh }),
    [user, token, loading, login, signup, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
