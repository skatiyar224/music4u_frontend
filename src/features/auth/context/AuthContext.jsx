import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getAuth, me } from "@/features/auth/lib/auth";
import { onAuthChanged, notifyAuthChanged } from "@/features/music/lib/session";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getAuth());
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const current = getAuth();
    if (!current?.token) return;
    try {
      const freshUser = await me();
      if (freshUser) {
        const updated = { ...current, user: freshUser };
        localStorage.setItem("auth.v1", JSON.stringify(updated));
        setAuth(updated);
      }
    } catch {}
  }, []);

  useEffect(() => {
    setAuth(getAuth());
    setLoading(false);
    refreshUser();

    const unsub = onAuthChanged(() => {
      setAuth(getAuth());
    });
    return unsub;
  }, [refreshUser]);

  const user = auth?.user || null;
  const planSlug = user?.plan_slug || "free";
  const isAdFree = Boolean(user?.ad_free || (planSlug && planSlug !== "free"));

  return (
    <AuthContext.Provider
      value={{
        user,
        token: auth?.token || null,
        isLoggedIn: !!auth?.token,
        planSlug,
        isAdFree,
        loading,
        refreshUser,
        notifyAuthChanged,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
