import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const AuthContext = createContext(null);
const SESSION_KEY = 'shallowseek_session';

function normalizeSession(input) {
  if (!input) return null;

  if (typeof input === 'string') {
    const email = input.trim();
    return email ? { email, name: '', profile_picture_url: '' } : null;
  }

  if (typeof input === 'object' && typeof input.email === 'string' && input.email.trim()) {
    return {
      id: input.id ?? null,
      email: input.email.trim(),
      name: input.name ?? '',
      profile_picture_url: input.profile_picture_url ?? '',
    };
  }

  return null;
}

function persistSession(session) {
  if (!session) {
    sessionStorage.removeItem(SESSION_KEY);
    return;
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function getStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const normalized = normalizeSession(parsed);

    if (!normalized) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }

    return normalized;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredSession);

  const login = useCallback((userInput) => {
    const session = normalizeSession(userInput);
    if (!session) return;

    persistSession(session);
    setUser(session);
  }, []);

  const updateUser = useCallback((patchOrUpdater) => {
    setUser((prev) => {
      if (!prev) return prev;

      const patch = typeof patchOrUpdater === 'function'
        ? patchOrUpdater(prev)
        : patchOrUpdater;

      const next = normalizeSession({ ...prev, ...(patch || {}) });
      persistSession(next);
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    persistSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      login,
      updateUser,
      logout,
    }),
    [user, login, updateUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an <AuthProvider>.');
  }
  return context;
}
