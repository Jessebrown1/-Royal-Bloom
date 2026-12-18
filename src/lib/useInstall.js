// src/lib/useInstall.js — "install as an app" support (Android/desktop prompt, iOS instructions).
import { useEffect, useState } from "react";

export const DISMISS_KEY = "rb_install_dismissed";
const WAIT_DAYS = 7;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const recentlyDismissed = () => {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY));
    return t && Date.now() - t < WAIT_DAYS * 86400000;
  } catch {
    return false;
  }
};

export const useInstall = () => {
  const [evt, setEvt] = useState(() => window.__rbInstallEvent || null);
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const onAvail = () => setEvt(window.__rbInstallEvent || null);
    const onInstalled = () => {
      setInstalled(true);
      window.__rbInstallEvent = null;
      setEvt(null);
    };
    window.addEventListener("rb-install-available", onAvail);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("rb-install-available", onAvail);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!evt) return false;
    evt.prompt();
    const { outcome } = await evt.userChoice;
    window.__rbInstallEvent = null;
    setEvt(null);
    return outcome === "accepted";
  };

  return {
    installed,
    canPrompt: !!evt,
    ios: isIOS() && !installed,
    install,
  };
};

