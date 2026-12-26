import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStore, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);

const ROLE_HOME = {
  shopper: '/plans/new',
  supermarket: '/store/inventory',
  admin: '/admin',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStore(null);
  }, []);

  const refresh = useCallback(async () => {
    const token = tokenStore.get();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api('/auth/me');
      setUser(res.user);
      setStore(res.store);
    } catch (err) {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    refresh();
  }, [logout, refresh]);

  async function login(email, password) {
    const res = await api('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    tokenStore.set(res.token);
    setUser(res.user);
    await refresh();
    return res.user;
  }

  async function register(payload) {
    const res = await api('/auth/register', {
      method: 'POST',
      body: payload,
    });
    tokenStore.set(res.token);
    setUser(res.user);
    await refresh();
    return res.user;
  }

  return (
    <AuthContext.Provider
      value={{ user, store, loading, login, register, logout, refresh, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function homeFor(role) {
  return ROLE_HOME[role] || '/';
}