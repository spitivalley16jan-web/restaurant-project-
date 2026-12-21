import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem("savora_admin_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("savora_admin_token") || null);
  const [authLoading, setAuthLoading] = useState(
    Boolean(localStorage.getItem("savora_admin_token"))
  );

  const clearAuth = useCallback(() => {
    localStorage.removeItem("savora_admin_token");
    localStorage.removeItem("savora_admin_user");
    setToken(null);
    setAdmin(null);
  }, []);

  const refreshAdmin = useCallback(async () => {
    const activeToken = localStorage.getItem("savora_admin_token");
    if (!activeToken) {
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await api.get("/api/admin/profile");
      setAdmin(res.data);
      localStorage.setItem("savora_admin_user", JSON.stringify(res.data));
      return res.data;
    } catch {
      clearAuth();
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  const login = async (email, password) => {
    const res = await api.post("/api/admin/auth/login", { email, password });
    localStorage.setItem("savora_admin_token", res.data.access_token);
    localStorage.setItem("savora_admin_user", JSON.stringify(res.data.user));
    setToken(res.data.access_token);
    setAdmin(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post("/api/admin/auth/logout");
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      clearAuth();
    }
  };

  const updateAdminState = useCallback((updated) => {
    setAdmin(updated);
    localStorage.setItem("savora_admin_user", JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: Boolean(admin && token),
        authLoading,
        login,
        logout,
        updateAdminState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
