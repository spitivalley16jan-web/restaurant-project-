import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [partner, setPartner] = useState(() => {
    try {
      const saved = localStorage.getItem("savora_rider_partner");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("savora_rider_token") || null);
  const [authLoading, setAuthLoading] = useState(
    Boolean(localStorage.getItem("savora_rider_token"))
  );

  const clearAuth = useCallback(() => {
    localStorage.removeItem("savora_rider_token");
    localStorage.removeItem("savora_rider_partner");
    setToken(null);
    setPartner(null);
  }, []);

  const refreshPartner = useCallback(async () => {
    const activeToken = localStorage.getItem("savora_rider_token");
    if (!activeToken) {
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await api.get("/api/delivery/profile");
      setPartner(res.data);
      localStorage.setItem("savora_rider_partner", JSON.stringify(res.data));
      return res.data;
    } catch {
      clearAuth();
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshPartner();
  }, [refreshPartner]);

  const _saveSession = (data) => {
    localStorage.setItem("savora_rider_token", data.access_token);
    localStorage.setItem("savora_rider_partner", JSON.stringify(data.partner));
    setToken(data.access_token);
    setPartner(data.partner);
  };

  const login = async (email, password) => {
    const res = await api.post("/api/delivery/auth/login", { email, password });
    _saveSession(res.data);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post("/api/delivery/auth/register", payload);
    _saveSession(res.data);
    return res.data;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post("/api/delivery/auth/logout");
      }
    } catch {
      // Ignore logout network issues
    } finally {
      clearAuth();
    }
  };

  const updatePartnerState = useCallback((updated) => {
    setPartner(updated);
    localStorage.setItem("savora_rider_partner", JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        partner,
        token,
        isAuthenticated: Boolean(partner && token),
        authLoading,
        login,
        register,
        logout,
        refreshPartner,
        updatePartnerState,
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
