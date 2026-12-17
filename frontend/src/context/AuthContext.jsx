import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { clearTradeInCredit } from '../modules/storefront/storefrontState';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('playgrid_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('playgrid_token')));

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('playgrid_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      localStorage.setItem('playgrid_user', JSON.stringify(data));
    } catch {
      localStorage.removeItem('playgrid_token');
      localStorage.removeItem('playgrid_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    const onExpired = () => {
      setUser(null);
    };
    window.addEventListener('playgrid:auth-expired', onExpired);
    return () => window.removeEventListener('playgrid:auth-expired', onExpired);
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('playgrid_token', data.access_token);
    localStorage.setItem('playgrid_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (persona = 'customer') => {
    const { data } = await api.post('/auth/demo-login', { persona });
    localStorage.setItem('playgrid_token', data.access_token);
    localStorage.setItem('playgrid_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('playgrid_token', data.access_token);
    localStorage.setItem('playgrid_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('playgrid_token');
    localStorage.removeItem('playgrid_user');
    clearTradeInCredit();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
