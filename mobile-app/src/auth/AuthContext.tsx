import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '@/api/client';
import { authApi } from '@/api/endpoints';
import { tokenStore } from '@/api/tokenStore';
import type { User } from '@/api/types';

interface AuthState {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (b: { email: string; password: string; fullName: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}

const Ctx = createContext<AuthState | null>(null);

/** Same accounts and JWT auth as the web client — one backend, one database. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  const logout = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    setUnauthorizedHandler(() => { void logout(); });
    (async () => {
      try {
        if (await tokenStore.load()) setUser(await authApi.me());
      } catch {
        await tokenStore.clear();
      } finally {
        setReady(true);
      }
    })();
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await authApi.login(email.trim(), password);
    await tokenStore.set(r.token);
    setUser(r.user);
  }, []);

  const register = useCallback(async (b: { email: string; password: string; fullName: string; phone?: string }) => {
    const r = await authApi.register(b);
    await tokenStore.set(r.token);
    setUser(r.user);
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout, setUser }), [user, ready, login, register, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
