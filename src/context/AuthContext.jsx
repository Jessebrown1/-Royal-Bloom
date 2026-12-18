// src/context/AuthContext.jsx — signed-in user + profile (name, phone, role).
import React, { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./contexts";
import { backend } from "../lib/backend";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [profileBlocked, setProfileBlocked] = useState(false);

  useEffect(() => {
    let alive = true;
    backend.getUser().then((u) => {
      if (!alive) return;
      setUser(u);
      if (!u) setReady(true);
    });
    const off = backend.onAuthChange((u, event) => {
      setUser(u);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (!u) {
        setProfile(null);
        setReady(true);
      }
    });
    return () => {
      alive = false;
      off();
    };
  }, []);

  // Load the profile whenever the signed-in user changes (outside the auth callback).
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    // If the database can't be reached (often a browser extension blocking it),
    // say so instead of waiting forever.
    const slow = setTimeout(() => alive && setProfileBlocked(true), 12000);
    backend
      .getProfile(user)
      .then((p) => alive && setProfile(p))
      .catch(() => alive && setProfile({ id: userId, email: user.email, name: "", phone: "", role: "customer" }))
      .finally(() => {
        clearTimeout(slow);
        if (alive) {
          setProfileBlocked(false);
          setReady(true);
        }
      });
    return () => {
      alive = false;
      clearTimeout(slow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (user) setProfile(await backend.getProfile(user));
  }, [user]);

  const value = {
    user,
    profile: user ? profile : null,
    ready: ready && (!user || !!profile),
    isAdmin: !!user && profile?.role === "admin",
    recovering,
    setRecovering,
    profileBlocked,
    signIn: backend.signIn,
    signUp: async (data) => {
      const res = await backend.signUp(data);
      const u = await backend.getUser();
      if (u) setProfile(await backend.getProfile(u));
      return res;
    },
    signInWithGoogle: backend.signInWithGoogle,
    signOut: backend.signOut,
    resetPassword: backend.resetPassword,
    updatePassword: backend.updatePassword,
    updateProfile: async (patch) => {
      await backend.updateProfile(user.id, patch);
      await refreshProfile();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
