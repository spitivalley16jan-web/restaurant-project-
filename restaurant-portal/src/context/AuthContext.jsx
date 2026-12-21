import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("savora_partner_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [restaurant, setRestaurant] = useState(() => {
    try {
      const saved = localStorage.getItem("savora_partner_restaurant");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("savora_partner_token") || null);
  const [authLoading, setAuthLoading] = useState(
    Boolean(localStorage.getItem("savora_partner_token"))
  );

  const clearAuth = useCallback(() => {
    localStorage.removeItem("savora_partner_token");
    localStorage.removeItem("savora_partner_user");
    localStorage.removeItem("savora_partner_restaurant");
    setToken(null);
    setUser(null);
    setRestaurant(null);
  }, []);

  const refreshPartner = useCallback(async () => {
    const activeToken = localStorage.getItem("savora_partner_token");
    if (!activeToken) {
      setAuthLoading(false);
      return null;
    }
    try {
      const [acctRes, restRes] = await Promise.all([
        api.get("/api/restaurant/account"),
        api.get("/api/restaurant/profile"),
      ]);
      setUser(acctRes.data);
      setRestaurant(restRes.data);
      localStorage.setItem("savora_partner_user", JSON.stringify(acctRes.data));
      localStorage.setItem("savora_partner_restaurant", JSON.stringify(restRes.data));
      return restRes.data;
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
    localStorage.setItem("savora_partner_token", data.access_token);
    localStorage.setItem("savora_partner_user", JSON.stringify(data.user));
    localStorage.setItem("savora_partner_restaurant", JSON.stringify(data.restaurant));
    setToken(data.access_token);
    setUser(data.user);
    setRestaurant(data.restaurant);
  };

  const login = async (email, password) => {
    const res = await api.post("/api/restaurant/auth/login", { email, password });
    _saveSession(res.data);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post("/api/restaurant/auth/register", payload);
    _saveSession(res.data);
    return res.data;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post("/api/restaurant/auth/logout");
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      clearAuth();
    }
  };

  const updateRestaurantState = useCallback((updated) => {
    setRestaurant(updated);
    localStorage.setItem("savora_partner_restaurant", JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        restaurant,
        token,
        isAuthenticated: Boolean(user && token),
        authLoading,
        login,
        register,
        logout,
        refreshPartner,
        updateRestaurantState,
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
