import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { postData, setAuthToken, setUnauthorizedHandler } from '../api/httpClient';
import type { AuthUser, LoginResponse } from '../types/api.types';
import { AuthContext, type AuthContextValue } from './auth-context';

const STORAGE_KEY = 'titanium.session';

interface Session {
  token: string;
  user: AuthUser;
}

const readSession = (): Session | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
};

const writeSession = (session: Session | null): void => {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin localStorage la sesión dura hasta recargar.
  }
};

const initialSession = readSession();
setAuthToken(initialSession?.token ?? null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(initialSession);

  const applySession = useCallback(
    (next: Session | null) => {
      setAuthToken(next?.token ?? null);
      writeSession(next);
      setSession(next);
      if (!next) queryClient.clear();
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await postData<LoginResponse>('/auth/login', { email, password });
      applySession(data);
      return data.user;
    },
    [applySession],
  );

  const logout = useCallback(() => applySession(null), [applySession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      applySession(null);
      toast.error('Tu sesión venció. Iniciá sesión de nuevo.');
    });
    return () => setUnauthorizedHandler(null);
  }, [applySession]);

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, isAuthenticated: Boolean(session), login, logout }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
