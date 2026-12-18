// src/context/ToastContext.jsx — small notifications in the corner.
import React, { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ToastContext } from "./contexts";

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 400);
  }, []);

  const toast = useCallback(
    (t) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, ...t }]);
      setTimeout(() => dismiss(id), t.duration || 3200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.leaving ? "is-leaving" : ""}`}>
            {t.image && <img src={t.image} alt="" />}
            <div className="toast-body">
              <strong>{t.title}</strong>
              {t.text && <span>{t.text}</span>}
            </div>
            {t.link && (
              <Link to={t.link.to} className="toast-link" onClick={() => dismiss(t.id)}>
                {t.link.label}
              </Link>
            )}
            <button className="toast-x" onClick={() => dismiss(t.id)} aria-label="Dismiss">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
