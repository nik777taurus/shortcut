import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearAuth,
  getProjectId,
  getToken,
  setAuth,
} from '../api/client';
import { parseJwt, isTokenExpired } from './jwt';

interface AuthUser {
  projectId: string;
  userId: string | null;
  accountId: string | null;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildUser(token: string): AuthUser | null {
  const payload = parseJwt(token);
  if (!payload?.project_id) return null;

  return {
    projectId: payload.project_id,
    userId: payload.user_id ?? null,
    accountId: payload.account_id ?? null,
  };
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  // Инициализация из localStorage
  useEffect(() => {
    const stored = getToken();
    if (!stored) return;

    if (isTokenExpired(stored)) {
      clearAuth();
      return;
    }

    const built = buildUser(stored);
    if (!built) {
      clearAuth();
      return;
    }

    setToken(stored);
    setUser(built);
  }, []);

  const login = useCallback((newToken: string) => {
    const built = buildUser(newToken);
    if (!built) {
      throw new Error('Некорректный токен: нет project_id');
    }
    setAuth(newToken, built.projectId);
    setToken(newToken);
    setUser(built);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: !!token && !!user,
      user,
      token,
      login,
      logout,
    }),
    [token, user, login, logout]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

// Вспомогательный хук — читает projectId (для компонентов, которым он нужен без контекста)
export const readProjectId = getProjectId;