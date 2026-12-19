// src/admin/Notifications.jsx — bell with a live notifications panel, plus pop-up alerts.
import React, { useEffect, useRef, useState } from "react";
import { BellIcon, BoxIcon, CloseIcon, ReceiptIcon, SparkIcon } from "../Components/Icons";

const ago = (t) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const KindIcon = ({ kind, size = 16 }) =>
  kind === "request" ? <SparkIcon size={size} /> : kind === "stock" ? <BoxIcon size={size} /> : <ReceiptIcon size={size} />;

export const NotifyBell = ({ n, prefs, update, onOpen }) => {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const [perm, setPerm] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const enableDesktop = async () => {
    if (perm === "granted") return update({ desktop: !prefs.desktop });
    const res = await Notification.requestPermission();
    setPerm(res);
    if (res === "granted") update({ desktop: true });
  };

  return (
    <div className="ad-notify" ref={box}>
      <button className={`icon-btn ad-bell ${open ? "is-on" : ""}`} onClick={() => setOpen((o) => !o)} aria-label={`Notifications, ${n.unread} unread`} aria-expanded={open}>
        <BellIcon />
        {n.unread > 0 && <span key={n.unread} className="ad-bell-count">{n.unread > 9 ? "9+" : n.unread}</span>}
      </button>
      {open && (
        <div className="ad-notify-panel" role="dialog" aria-label="Notifications">
          <div className="ad-notify-head">
            <strong>Notifications</strong>
            <div>
              {n.unread > 0 && <button className="ad-link" onClick={n.markAll}>Mark all read</button>}
            </div>
          </div>
          {n.notes.length === 0 ? (
            <div className="ad-notify-empty">
              <BellIcon size={26} />
              <p>You're all caught up.</p>
              <small>New orders, custom requests and low-stock alerts appear here instantly.</small>
            </div>
          ) : (
            <ul className="ad-notify-list">
              {n.notes.slice(0, 30).map((x) => (
                <li key={x.id}>
                  <button className={`ad-notify-item ${x.read ? "" : "is-unread"}`} onClick={() => { onOpen(x); setOpen(false); }}>
                    <span className={`ad-notify-ic ad-notify-ic--${x.kind}`}><KindIcon kind={x.kind} /></span>
                    <span className="ad-notify-text">
                      <strong>{x.title}</strong>
                      <small>{x.text}</small>
                      <em>{ago(x.at)}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="ad-notify-foot">
            <label className="ad-switch">
              <input type="checkbox" checked={prefs.sound} onChange={(e) => update({ sound: e.target.checked })} />
              <i /> Sound
            </label>
            {perm !== "unsupported" && perm !== "denied" && (
              <label className="ad-switch">
                <input type="checkbox" checked={prefs.desktop && perm === "granted"} onChange={enableDesktop} />
                <i /> Desktop alerts
              </label>
            )}
            <button className="ad-link" onClick={n.test}>Test</button>
            {n.notes.length > 0 && <button className="ad-link" onClick={n.clear}>Clear</button>}
          </div>
          {perm === "denied" && <p className="ad-notify-note">Desktop alerts are blocked in this browser's site settings.</p>}
        </div>
      )}
    </div>
  );
};

export const NotifyPops = ({ n, onOpen }) => (
  <div className="ad-pops" aria-live="polite">
    {n.pops.map((x) => (
      <div key={x.id} className={`ad-pop ad-pop--${x.kind}`} role="status">
        <button className="ad-pop-main" onClick={() => { onOpen(x); n.dismissPop(x.id); }}>
          <span className={`ad-notify-ic ad-notify-ic--${x.kind}`}><KindIcon kind={x.kind} /></span>
          <span className="ad-notify-text">
            <strong>{x.title}</strong>
            <small>{x.text}</small>
          </span>
        </button>
        <button className="ad-pop-x" onClick={() => n.dismissPop(x.id)} aria-label="Dismiss"><CloseIcon size={14} /></button>
        <i className="ad-pop-timer" />
      </div>
    ))}
  </div>
);
