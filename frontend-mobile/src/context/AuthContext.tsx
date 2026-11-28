// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authService } from '../services/authService';
import { User } from '../types/user';
import { STORAGE_KEYS } from '../constants/config';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const savedToken = await SecureStore.getItemAsync(STORAGE_KEYS.TOKEN);
        const savedUser = await SecureStore.getItemAsync(STORAGE_KEYS.USER);
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  const persist = async (u: User, t: string) => {
    setUser(u); setToken(t);
    await SecureStore.setItemAsync(STORAGE_KEYS.TOKEN, t);
    await SecureStore.setItemAsync(STORAGE_KEYS.USER, JSON.stringify(u));
  };

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    const u = res.user ?? res.data?.user;
    const t = res.token ?? res.data?.token;
    if (!u || !t) throw new Error('Respons login tidak valid');
    await persist(u, t);
  }, []);

  // FUNGSI REGISTER HARUS ADA DI SINI
  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await authService.register({ name, email, password });
    const u = res.user ?? res.data?.user;
    const t = res.token ?? res.data?.token;
    if (!u || !t) throw new Error('Respons registrasi tidak valid');
    await persist(u, t);
  }, []);

  const logout = useCallback(async () => {
    setUser(null); setToken(null);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.USER);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.getMe();
      const u = res.user ?? res.data;
      if (u) {
        setUser(u);
        await SecureStore.setItemAsync(STORAGE_KEYS.USER, JSON.stringify(u));
      }
    } catch {}
  }, []);

  // PASTIKAN 'register' MASUK KE DALAM VALUE INI
  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}