import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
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
  const [loading, setLoading] = useState(() => Boolean(getAdminToken()));
  const [offline, setOffline] = useState(false);

  const loadUser = useCallback(() => {
    if (!getAdminToken()) return setLoading(false);
    fetchAdminMe()
      .then((res) => {
        setUser(res.user);
        setOffline(false);
      })
      .catch((err) => {
        // Log out only when the server refuses the login. A lost connection must not sign the owner out.
        const refused = err?.status === 401 || err?.status === 403;
        if (refused) setAdminToken(null);
        setOffline(!refused);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const retry = () => {
    setLoading(true);
    loadUser();
  };

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("manflag-admin-unauthorized", handleUnauthorized);
    return () =>
      window.removeEventListener("manflag-admin-unauthorized", handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await adminLogin({ email, password });
    setAdminToken(res.token);
    setOffline(false);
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
    <AdminAuthContext.Provider value={{ user, loading, offline, retry, login, logout, setUser }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
};
