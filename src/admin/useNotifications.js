// src/admin/useNotifications.js — real-time alerts for the admin: new orders,
// new custom requests and low stock. Shows a pop-up, plays a soft chime and (if
// allowed) a desktop notification when the tab is in the background.
import { useCallback, useEffect, useRef, useState } from "react";
import { load, money, save } from "../lib/util";

const KEY = "rb_admin_notes_v1";
const SEEN_KEY = "rb_admin_last_seen";
const MAX = 60;

let audio = null;
const chime = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.5);
      o.connect(g).connect(audio.destination);
      o.start(t + i * 0.12);
      o.stop(t + i * 0.12 + 0.55);
    });
  } catch {
    /* sound is optional */
  }
};

const toNote = (type, p) => {
  if (type === "order")
    return {
      id: `o-${p.id}`,
      kind: "order",
      title: "New order",
      text: `${p.customer?.name || "A customer"} · ${money(p.subtotal || 0)} · ${p.items?.length || 0} item${p.items?.length === 1 ? "" : "s"}`,
      to: "/admin/orders",
      at: p.createdAt || Date.now(),
    };
  if (type === "request")
    return {
      id: `r-${p.id}`,
      kind: "request",
      title: "New custom request",
      text: `${p.contact?.name || "A customer"} · ${p.type}${p.quantity > 1 ? ` × ${p.quantity}` : ""}`,
      to: "/admin/requests",
      at: p.createdAt || Date.now(),
    };
  return {
    id: `s-${p.id}-${p.stock}`,
    kind: "stock",
    title: p.stock <= 0 ? "Sold out" : "Low stock",
    text: `${p.name} — ${p.stock <= 0 ? "none left" : `${p.stock} left`}`,
    to: "/admin/products",
    at: Date.now(),
  };
};

export const useNotifications = (prefs, onOpen) => {
  const [notes, setNotes] = useState(() => load(KEY, []));
  const [pops, setPops] = useState([]);
  const prefsRef = useRef(prefs);
  const openRef = useRef(onOpen);
  useEffect(() => {
    prefsRef.current = prefs;
    openRef.current = onOpen;
  });

  useEffect(() => {
    save(KEY, notes.slice(0, MAX));
  }, [notes]);

  // Browsers only allow sound after the first click; wake the audio then.
  useEffect(() => {
    const wake = () => audio?.state === "suspended" && audio.resume();
    window.addEventListener("pointerdown", wake);
    return () => window.removeEventListener("pointerdown", wake);
  }, []);

  useEffect(() => {
    const add = (list, { quiet }) => {
      if (!list.length) return;
      setNotes((prev) => {
        const ids = new Set(prev.map((n) => n.id));
        const fresh = list.filter((n) => !ids.has(n.id)).map((n) => ({ ...n, read: false }));
        return fresh.length ? [...fresh, ...prev].sort((a, b) => b.at - a.at).slice(0, MAX) : prev;
      });
      if (quiet) return;
      const p = prefsRef.current;
      if (p.sound) chime();
      list.forEach((n) => {
        setPops((prev) => [...prev.filter((x) => x.id !== n.id), n].slice(-3));
        setTimeout(() => setPops((prev) => prev.filter((x) => x.id !== n.id)), 7000);
        if (p.desktop && document.hidden && "Notification" in window && Notification.permission === "granted") {
          try {
            const d = new Notification(`${n.title} — Royal Bloom`, { body: n.text, icon: "/icons/icon-192.png", tag: n.id });
            d.onclick = () => {
              window.focus();
              setNotes((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
              openRef.current?.(n);
              d.close();
            };
          } catch {
            /* some browsers only allow notifications from a service worker */
          }
        }
      });
    };

    const onEvent = (e) => {
      const { type, payload } = e.detail || {};
      const lastSeen = Number(localStorage.getItem(SEEN_KEY) || 0);
      if (type === "baseline-orders" || type === "baseline-requests") {
        // Things that arrived while the dashboard was closed: list them quietly.
        if (lastSeen) {
          const kind = type === "baseline-orders" ? "order" : "request";
          add(payload.filter((x) => x.createdAt > lastSeen).map((x) => toNote(kind, x)), { quiet: true });
        }
      } else if (type) {
        add([toNote(type, payload)], { quiet: false });
      }
      localStorage.setItem(SEEN_KEY, String(Date.now()));
    };
    window.addEventListener("rb-admin", onEvent);
    const stamp = () => localStorage.setItem(SEEN_KEY, String(Date.now()));
    window.addEventListener("pagehide", stamp);
    return () => {
      window.removeEventListener("rb-admin", onEvent);
      window.removeEventListener("pagehide", stamp);
    };
  }, []);

  const unread = notes.filter((n) => !n.read).length;

  // Unread count in the browser tab title.
  useEffect(() => {
    const base = "Admin — Kim's Royal Bloom";
    document.title = unread ? `(${unread}) ${base}` : base;
    return () => {
      document.title = "Kim's Royal Bloom — Handmade Beads";
    };
  }, [unread]);

  const markRead = useCallback((id) => setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n))), []);
  const markAll = useCallback(() => setNotes((prev) => prev.map((n) => ({ ...n, read: true }))), []);
  const clear = useCallback(() => setNotes([]), []);
  const dismissPop = useCallback((id) => setPops((prev) => prev.filter((x) => x.id !== id)), []);
  const test = useCallback(() => {
    const n = { id: `t-${Date.now()}`, kind: "order", title: "Test notification", text: "This is how new orders will appear.", to: "/admin/orders", at: Date.now() };
    setPops((prev) => [...prev, n].slice(-3));
    setTimeout(() => setPops((prev) => prev.filter((x) => x.id !== n.id)), 5000);
    if (prefsRef.current.sound) chime();
  }, []);

  return { notes, unread, pops, markRead, markAll, clear, dismissPop, test };
};
