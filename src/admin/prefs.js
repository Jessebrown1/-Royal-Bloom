// src/admin/prefs.js — the admin's dashboard look and notification settings.
// Saved in this browser straight away and on the admin's profile, so it follows them
// to other devices (the newer copy wins).
import { useCallback, useMemo, useRef, useState } from "react";
import { backend } from "../lib/backend";
import { load, save } from "../lib/util";

export const ACCENTS = [
  { id: "Burgundy", hex: "#8b1e3f" },
  { id: "Rose", hex: "#c2416b" },
  { id: "Plum", hex: "#6b2d6e" },
  { id: "Sapphire", hex: "#24508f" },
  { id: "Emerald", hex: "#1f6b4f" },
  { id: "Gold", hex: "#9a7546" },
  { id: "Coral", hex: "#c4553b" },
  { id: "Onyx", hex: "#2b2b2e" },
];

export const DEFAULT_PREFS = {
  accent: "#8b1e3f",
  density: "comfortable",
  radius: "rounded",
  font: "serif",
  glow: true,
  motion: true,
  sound: true,
  desktop: false,
  updatedAt: 0,
};

const KEY = "rb_admin_prefs";

export const usePrefs = (profile) => {
  const [local, setLocal] = useState(() => load(KEY, null));
  const remote = profile?.adminPrefs;
  const prefs = useMemo(() => {
    const newest = (remote?.updatedAt || 0) > (local?.updatedAt || 0) ? remote : local;
    return { ...DEFAULT_PREFS, ...(newest || {}) };
  }, [local, remote]);

  const timer = useRef(0);
  const update = useCallback(
    (patch) => {
      const next = { ...prefs, ...patch, updatedAt: Date.now() };
      setLocal(next);
      save(KEY, next);
      clearTimeout(timer.current);
      if (profile?.id) {
        timer.current = setTimeout(() => backend.saveAdminPrefs(profile.id, next).catch(() => {}), 800);
      }
    },
    [prefs, profile?.id]
  );
  const reset = useCallback(() => update({ ...DEFAULT_PREFS }), [update]);
  return { prefs, update, reset };
};
