// src/lib/googleIdentity.js — Google's own sign-in pop-up (Google Identity Services).
// Gives us a Google access token that Firebase turns into a signed-in user, without
// going through Firebase's redirect/handler pages (which some browsers break).
let loading = null;

export const gisReady = () => !!window.google?.accounts?.oauth2;

export const loadGis = () => {
  if (gisReady()) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error("Couldn't load Google sign-in."));
      };
      document.head.appendChild(s);
    });
  }
  return loading;
};

// Must be called straight from a click so the browser allows the pop-up.
export const googleAccessToken = (clientId) =>
  new Promise((resolve, reject) => {
    const fail = (code, message) => reject(Object.assign(new Error(message || code), { code: `gis/${code}` }));
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      prompt: "select_account",
      callback: (r) => (r?.access_token ? resolve(r.access_token) : fail(r?.error || "no_token", r?.error_description)),
      error_callback: (e) => fail(e?.type || "unknown", e?.message),
    });
    client.requestAccessToken();
  });

// ---------- Full-page fallback (no pop-up, no Firebase redirect pages) ----------
// The whole tab goes to Google and comes back to /auth/google with a token.
// The check value lives in localStorage, which survives the trip.
const STATE_KEY = "rb_google_oauth";
export const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export const startGoogleRedirect = (clientId, next) => {
  const state = (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`).replace(/[^\w-]/g, "");
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ state, next: safeNext(next), t: Date.now() }));
  } catch {
    /* storage blocked: the return page will explain */
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${window.location.origin}/auth/google`,
    response_type: "token",
    scope: "openid email profile",
    prompt: "select_account",
    include_granted_scopes: "true",
    state,
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
};

export const readGoogleRedirect = () => {
  const h = new URLSearchParams(window.location.hash.slice(1));
  // Remove the token from the address bar straight away.
  window.history.replaceState(null, "", window.location.pathname);
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
    localStorage.removeItem(STATE_KEY);
  } catch {
    saved = null;
  }
  const next = safeNext(saved?.next);
  const error = h.get("error");
  if (error) return { next, error: error === "access_denied" ? "Google sign-in was cancelled." : `Google sign-in failed (${error}).` };
  const token = h.get("access_token");
  if (!token || !saved || saved.state !== h.get("state") || Date.now() - saved.t > 15 * 60 * 1000)
    return { next, error: "That sign-in link is invalid or has expired. Please try again." };
  return { next, token };
};
