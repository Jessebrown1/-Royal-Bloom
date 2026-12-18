// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./Components/ErrorBoundary";
import { CartProvider } from "./context/CartContext";
import { StoreProvider } from "./context/StoreContext";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import "./styles/site.css";
import "./styles/admin.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
        <StoreProvider>
          <CartProvider>
            <ToastProvider>
              <ErrorBoundary>
                <App />
              </ErrorBoundary>
            </ToastProvider>
          </CartProvider>
        </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// A tab opened before a new release may ask for page files that no longer exist:
// reload once to pick up the new version instead of showing a blank page.
window.addEventListener("vite:preloadError", (e) => {
  if (sessionStorage.getItem("rb_chunk_reload")) return;
  e.preventDefault();
  sessionStorage.setItem("rb_chunk_reload", "1");
  window.location.reload();
});
// Once a page has loaded fine, allow the auto-reload again for the next release.
window.addEventListener("load", () => setTimeout(() => sessionStorage.removeItem("rb_chunk_reload"), 10000));

// Installable web app: cache the shop for fast repeat visits (production builds only).
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
