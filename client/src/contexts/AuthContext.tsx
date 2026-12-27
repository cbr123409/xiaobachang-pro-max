import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authClient } from '@lark-apaas/client-toolkit/auth';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { fetchMe, mergeGuestProgress } from '@client/src/api/arena';
import {
  getGuestId,
  markGuestMerged,
  resetGuestMergeFlag,
  shouldMergeGuestProgress,
} from '@client/src/utils/guest-id';
import type { MeResponse } from '@shared/api.interface';

type AuthStatus = 'loading' | 'ready';

interface AuthContextValue {
  status: AuthStatus;
  me: MeResponse | null;
  isGuest: boolean;
  refresh: () => Promise<void>;
  updateMe: (me: MeResponse) => void;
  login: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [me, setMe] = useState<MeResponse | null>(null);
  const mergingRef = useRef(false);

  const loadMe = useCallback(async (): Promise<MeResponse | null> => {
    try {
      const data = await fetchMe();
      if (!data) return null;
      if (
        !data.profile.isGuest &&
        shouldMergeGuestProgress(data.profile.userId) &&
        !mergingRef.current
      ) {
        mergingRef.current = true;
        try {
          const result = await mergeGuestProgress(getGuestId());
          markGuestMerged(data.profile.userId);
          if (result.merged) {
            logger.info(`已把游客进度合并到账号，共转入 ${result.mergedLevels} 关`);
            return (await fetchMe()) ?? data;
          }
        } catch (error) {
          logger.error('合并游客进度失败', error);
        } finally {
          mergingRef.current = false;
        }
      }
      return data;
    } catch (error) {
      logger.error('获取靶场档案失败', error);
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    const data = await loadMe();
    if (data) setMe(data);
    setStatus('ready');
  }, [loadMe]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateMe = useCallback((next: MeResponse) => {
    setMe(next);
  }, []);

  const login = useCallback(() => {
    void authClient.session.redirectToLogin();
  }, []);

  const logout = useCallback(async () => {
    try {
      const result = await authClient.session.signOut();
      if (result.error) {
        logger.error('退出登录失败', result.error.message);
      }
    } catch (error) {
      logger.error('退出登录异常', error);
    }
    resetGuestMergeFlag();
    await refresh();
  }, [refresh]);

  const isGuest = me ? me.profile.isGuest : true;

  const value = useMemo<AuthContextValue>(
    () => ({ status, me, isGuest, refresh, updateMe, login, logout }),
    [status, me, isGuest, refresh, updateMe, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuthState(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthState 必须在 AuthProvider 内使用');
  return ctx;
}
