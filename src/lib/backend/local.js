// src/lib/backend/local.js — DEMO MODE backend that keeps everything in this
// browser's localStorage. Same interface as the Firebase backend so the site
// works before a database is connected. Not secure: for previewing only.
import { seedProducts } from "../../data/products";
import { STORE } from "../../config";
import { load, save } from "../util";

// Re-read on changes from other tabs and every few seconds; returns an unsubscribe.
const poll = (read, cb) => {
  let alive = true;
  const run = () => read().then((v) => alive && cb(v)).catch(() => {});
  run();
  const t = setInterval(run, 5000);
  window.addEventListener("storage", run);
  return () => {
    alive = false;
    clearInterval(t);
    window.removeEventListener("storage", run);
  };
};

const K = {
  products: "rb_products_v1",
  orders: "rb_orders_v1",
  settings: "rb_settings_v1",
  requests: "rb_requests_v1",
  users: "rb_users_v1",
  session: "rb_session_v1",
};

const hash = async (text) => {
  if (!window.crypto?.subtle) throw new Error("Accounts need a secure (https or localhost) connection.");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

const listeners = new Set();
const emit = () => {
  const u = currentUser();
  listeners.forEach((cb) => cb(u));
};

const users = () => load(K.users, []);
const currentUser = () => {
  const id = load(K.session, null);
  const u = id && users().find((x) => x.id === id);
  return u ? { id: u.id, email: u.email } : null;
};
const isAdmin = (email) =>
  STORE.demoAdminEmails.map((e) => e.toLowerCase()).includes((email || "").toLowerCase());

export const createLocalBackend = () => ({
  mode: "local",

  async listProducts() {
    return load(K.products, null) || seedProducts;
  },
  async saveProduct(p) {
    const list = load(K.products, null) || seedProducts;
    let saved;
    let next;
    if (p.id && list.some((x) => x.id === p.id)) {
      next = list.map((x) => (x.id === p.id ? (saved = { ...x, ...p }) : x));
    } else {
      const id = Math.max(0, ...list.map((x) => x.id)) + 1;
      saved = { active: true, createdAt: Date.now(), ...p, id };
      next = [saved, ...list];
    }
    if (!save(K.products, next)) throw new Error("Browser storage is full — try a smaller image.");
    return saved;
  },
  async deleteProduct(id) {
    save(K.products, (load(K.products, null) || seedProducts).filter((x) => x.id !== id));
  },
  async importCatalog() {
    save(K.products, seedProducts);
    return seedProducts;
  },
  async resetProducts() {
    save(K.products, seedProducts);
    return seedProducts;
  },
  async replaceProducts(list) {
    save(K.products, list);
  },

  // Demo mode: "live" updates by re-reading this browser's storage.
  watchProducts(opts, cb) {
    return poll(() => this.listProducts(opts), cb);
  },
  watchOrders(opts, cb) {
    return poll(() => this.listOrders(opts), cb);
  },
  watchRequests(opts, cb) {
    return poll(() => this.listRequests(opts), cb);
  },
  async saveAdminPrefs(uid, prefs) {
    save(`rb_admin_prefs_${uid}`, prefs);
  },

  async listOrders() {
    const u = currentUser();
    if (!u) return [];
    const all = load(K.orders, []);
    return isAdmin(u.email) ? all : all.filter((o) => o.userId === u.id);
  },
  async createOrder(o) {
    save(K.orders, [{ ...o, status: "pending" }, ...load(K.orders, [])]);
  },
  async updateOrder(id, patch) {
    save(K.orders, load(K.orders, []).map((o) => (o.id === id ? { ...o, ...patch } : o)));
  },
  async deleteOrder(id) {
    save(K.orders, load(K.orders, []).filter((o) => o.id !== id));
  },
  async replaceOrders(list) {
    save(K.orders, list);
  },

  async listRequests() {
    const u = currentUser();
    if (!u) return [];
    const all = load(K.requests, []);
    return isAdmin(u.email) ? all : all.filter((r) => r.userId === u.id);
  },
  async createRequest(r) {
    if (!save(K.requests, [{ ...r, status: "new" }, ...load(K.requests, [])]))
      throw new Error("Browser storage is full — try smaller photos.");
  },
  async updateRequest(id, patch) {
    save(K.requests, load(K.requests, []).map((r) => (r.id === id ? { ...r, ...patch } : r)));
  },
  async deleteRequest(id) {
    save(K.requests, load(K.requests, []).filter((r) => r.id !== id));
  },
  async getSettings() {
    return load(K.settings, {});
  },
  async saveSettings(s) {
    save(K.settings, s);
  },

  prepareGoogle() {},
  async signInWithGoogleToken() {
    throw new Error("Google sign-in needs Firebase (see SETUP.md).");
  },
  async takeAuthError() {
    return "";
  },
  async getUser() {
    return currentUser();
  },
  onAuthChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async getProfile(user) {
    const u = users().find((x) => x.id === user.id) || {};
    return { id: user.id, email: u.email, name: u.name || "", phone: u.phone || "", role: isAdmin(u.email) ? "admin" : "customer", adminPrefs: load(`rb_admin_prefs_${user.id}`, null) };
  },
  async signUp({ name, email, phone, password }) {
    const list = users();
    const mail = email.trim().toLowerCase();
    if (list.some((u) => u.email === mail)) throw new Error("An account with this email already exists. Try logging in.");
    const salt = crypto.getRandomValues(new Uint32Array(2)).join("-");
    const user = { id: `u_${Date.now().toString(36)}`, email: mail, name, phone, salt, pass: await hash(salt + password) };
    save(K.users, [...list, user]);
    save(K.session, user.id);
    emit();
    return { needsConfirm: false };
  },
  async signIn({ email, password }) {
    const u = users().find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.pass !== (await hash(u.salt + password))) throw new Error("That email and password don't match an account.");
    save(K.session, u.id);
    emit();
  },
  async signInWithGoogle() {
    throw new Error("Google sign-in starts working once the store is connected to Firebase (see SETUP.md).");
  },
  async signOut() {
    localStorage.removeItem(K.session);
    emit();
  },
  async resetPassword() {
    throw new Error("Password reset emails work once Firebase is connected.");
  },
  async updatePassword() {
    throw new Error("Password reset works once Firebase is connected.");
  },
  async updateProfile(userId, { name, phone }) {
    save(K.users, users().map((u) => (u.id === userId ? { ...u, name, phone } : u)));
  },
});
