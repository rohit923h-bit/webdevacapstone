import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredAuth, setStoredAuth } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => getStoredAuth());
  const [loading, setLoading] = useState(() => Boolean(getStoredAuth()?.accessToken));

  const persistAuth = useCallback((nextAuth) => {
    setStoredAuth(nextAuth);
    setAuthState(nextAuth);
  }, []);

  const logout = useCallback(async () => {
    const current = getStoredAuth();
    try {
      if (current?.refreshToken) {
        await apiFetch(
          '/auth/logout',
          {
            method: 'POST',
            body: JSON.stringify({ refreshToken: current.refreshToken }),
          },
          false
        );
      }
    } catch {
      // Clear local auth even if logout request fails
    } finally {
      persistAuth(null);
    }
  }, [persistAuth]);

  const refreshProfile = useCallback(async () => {
    const current = getStoredAuth();
    if (!current?.accessToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await apiFetch('/auth/me');
      const next = {
        ...getStoredAuth(),
        user: res.data.user,
      };
      persistAuth(next);
      return res.data.user;
    } catch {
      persistAuth(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistAuth]);

  useEffect(() => {
    refreshProfile();

    const handleUpdated = (event) => {
      if (event.detail) setAuthState(event.detail);
    };
    const handleExpired = () => {
      persistAuth(null);
    };

    window.addEventListener('hirehub:authUpdated', handleUpdated);
    window.addEventListener('hirehub:authExpired', handleExpired);
    return () => {
      window.removeEventListener('hirehub:authUpdated', handleUpdated);
      window.removeEventListener('hirehub:authExpired', handleExpired);
    };
  }, [refreshProfile, persistAuth]);

  const login = async (credentials) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    const nextAuth = {
      user: res.data.user,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
    };
    persistAuth(nextAuth);
    return res.data.user;
  };

  const register = async (formData) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    const nextAuth = {
      user: res.data.user,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
    };
    persistAuth(nextAuth);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await apiFetch('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const nextAuth = {
      ...getStoredAuth(),
      user: res.data.user,
    };
    persistAuth(nextAuth);
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user: authState?.user || null,
        accessToken: authState?.accessToken || null,
        refreshToken: authState?.refreshToken || null,
        isAuthenticated: Boolean(authState?.user && authState?.accessToken),
        loading,
        login,
        register,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
