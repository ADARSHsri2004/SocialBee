import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { MeView } from '@socialbee/shared';
import { api } from './api';
import { currentRefreshToken, http, loadTokens, saveTokens, setAuthLostHandler } from './http';

type Auth = { user: MeView | null; ready: boolean; completeAuth: () => Promise<void>; reload: () => Promise<void>; signOut: () => Promise<void> };
const Ctx = createContext<Auth>({ user: null, ready: false, completeAuth: async () => {}, reload: async () => {}, signOut: async () => {} });

/** Session = tokens in SecureStore plus the current user from /me. Rotation and expiry are handled in http.ts. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<MeView | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    setUser(await api.me());
  }, []);
  const completeAuth = useCallback(async () => {
    qc.clear();
    await reload();
  }, [qc, reload]);
  const signOut = useCallback(async () => {
    const refreshToken = currentRefreshToken();
    if (refreshToken) await http('POST', '/auth/logout', { refreshToken }, { auth: false }).catch(() => {});
    await saveTokens(null);
    qc.clear();
    setUser(null);
  }, [qc]);

  useEffect(() => {
    setAuthLostHandler(() => {
      qc.clear();
      setUser(null);
    });
    loadTokens()
      .then((t) =>
        t
          ? api
              .me()
              .then(setUser)
              .catch(() => {})
          : undefined,
      )
      .finally(() => setReady(true));
  }, [qc]);

  return <Ctx.Provider value={{ user, ready, completeAuth, reload, signOut }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
