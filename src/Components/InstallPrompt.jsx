// src/Components/InstallPrompt.jsx — invites signed-in customers to install the store as an app.
import React, { useState } from "react";
import { useInstall, recentlyDismissed, DISMISS_KEY } from "../lib/useInstall";
import { useAuth } from "../context/contexts";
import { CloseIcon, ShareIcon, PlusIcon } from "./Icons";

const InstallPrompt = () => {
  const { user, ready } = useAuth();
  const { installed, canPrompt, ios, install } = useInstall();
  const [hidden, setHidden] = useState(recentlyDismissed);
  const [closing, setClosing] = useState(false);

  const show = ready && user && !installed && !hidden && (canPrompt || ios);
  if (!show) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setClosing(true);
    setTimeout(() => setHidden(true), 350);
  };

  return (
    <div className={`install ${closing ? "is-closing" : ""}`} role="dialog" aria-label="Install the Royal Bloom app">
      <img src="/icons/icon-192.png" alt="" className="install-icon" width="56" height="56" />
      <div className="install-text">
        <strong>Get the Royal Bloom app</strong>
        {canPrompt ? (
          <span>Shop faster from your home screen — it opens like an app.</span>
        ) : (
          <span>
            Tap <ShareIcon size={14} /> <b>Share</b>, then <PlusIcon size={14} /> <b>Add to Home Screen</b>.
          </span>
        )}
      </div>
      {canPrompt && (
        <button className="btn btn--sm" onClick={async () => { if (await install()) setHidden(true); }}>
          <span>Install</span>
        </button>
      )}
      <button className="icon-btn install-x" onClick={dismiss} aria-label="Not now">
        <CloseIcon size={18} />
      </button>
    </div>
  );
};

export default InstallPrompt;
