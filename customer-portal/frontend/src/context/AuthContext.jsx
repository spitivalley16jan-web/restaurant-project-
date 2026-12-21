import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("savora_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("savora_token") || null);
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem("savora_token")));

  const clearAuth = useCallback(() => {
    localStorage.removeItem("savora_token");
    localStorage.removeItem("savora_user");
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem("savora_token");
    if (!activeToken) {
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await api.get("/api/users/me");
      setUser(res.data);
      localStorage.setItem("savora_user", JSON.stringify(res.data));
      return res.data;
    } catch {
      clearAuth();
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    localStorage.setItem("savora_token", res.data.access_token);
    localStorage.setItem("savora_user", JSON.stringify(res.data.user));
    setToken(res.data.access_token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post("/api/auth/register", payload);
    localStorage.setItem("savora_token", res.data.access_token);
    localStorage.setItem("savora_user", JSON.stringify(res.data.user));
    setToken(res.data.access_token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post("/api/auth/logout");
      }
    } catch (err) {
      // Ignore network errors during logout cleanup
      console.warn(getErrorMessage(err));
    } finally {
      clearAuth();
    }
  };

  const updateUserState = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("savora_user", JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        authLoading,
        login,
        register,
        logout,
        refreshUser,
        updateUserState,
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
