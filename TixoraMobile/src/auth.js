import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { customerApi, TOKEN_KEY, USER_KEY } from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const t = await AsyncStorage.getItem(TOKEN_KEY);
      const u = await AsyncStorage.getItem(USER_KEY);
      if (t && u) setUser(JSON.parse(u));
      setReady(true);
    })();
  }, []);

  const login = async (email, password) => {
    const res = await customerApi.login(email, password);
    const d = res.data || res;
    const token = d.token || res.token;
    const u = d.user || res.user;
    if (!token) throw new Error("Token tidak ditemukan di response login.");
    if (u?.role && String(u.role).toUpperCase() !== "USER")
      throw new Error("Aplikasi mobile hanya untuk akun customer (USER).");
    await AsyncStorage.setItem(TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u || {}));
    setUser(u || {});
  };

  const logout = async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, ready, login, logout, setUser }}>{children}</Ctx.Provider>;
}
