import React, { createContext, useContext, useEffect, useState } from "react";
import {
  adminLogin,
  adminLogout,
  fetchAdminMe,
  getAdminToken,
  setAdminToken,
} from "../api/adminApi";

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchAdminMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        setAdminToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("manflag-admin-unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("manflag-admin-unauthorized", handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await adminLogin({ email, password });
    setAdminToken(res.token);
    setUser(res.user);
    return res;
  };

  const logout = async () => {
    try {
      await adminLogout();
    } catch {
      // ignore if token already invalidated
    } finally {
      setAdminToken(null);
      setUser(null);
    }
  };

  return (
    <AdminAuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
};
