import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, cartAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verify stored token on mount
  useEffect(() => {
    const token = localStorage.getItem('mok_token') || localStorage.getItem('mokshita_token');
    if (!token) {
      Promise.resolve().then(() => {
        setLoading(false);
      });
      return;
    }

    authAPI.me()
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('mok_token');
        localStorage.removeItem('mokshita_token');
        localStorage.removeItem('mok_user');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('mok_token', data.token);
    localStorage.setItem('mok_user', JSON.stringify(data.user));
    setUser(data.user);

    // Merge guest cart if any
    try {
      const guestCart = JSON.parse(localStorage.getItem('mok_guest_cart') || '[]');
      if (guestCart.length > 0) {
        await cartAPI.sync(guestCart);
        localStorage.removeItem('mok_guest_cart');
      }
    } catch { /* non-fatal */ }

    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authAPI.register(payload);
    if (data.token) {
      localStorage.setItem('mok_token', data.token);
      localStorage.setItem('mok_user', JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('mok_token');
    localStorage.removeItem('mokshita_token');
    localStorage.removeItem('mok_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await authAPI.me();
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
