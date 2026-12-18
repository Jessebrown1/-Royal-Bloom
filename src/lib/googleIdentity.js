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
