// src/context/StoreContext.jsx — catalog, orders, wishlist and settings,
// loaded from the backend (Firebase, or demo mode in this browser).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StoreContext, useAuth } from "./contexts";
import { seedProducts, resolveImage } from "../data/products";
import { STORE } from "../config";
import { backend, isDemo } from "../lib/backend";
import { load, save } from "../lib/util";

// Admin dashboard listens for these to show real-time notifications.
const emitAdmin = (type, payload) => window.dispatchEvent(new CustomEvent("rb-admin", { detail: { type, payload } }));
const LOW_STOCK = 3;

const defaultSettings = {
  whatsapp: STORE.whatsapp,
  announcement: "Handmade in small batches · Order directly on WhatsApp",
  deliveryNote: "Delivery fee is confirmed on WhatsApp based on your location.",
};

export const StoreProvider = ({ children }) => {
  const { user, profile } = useAuth();
  const [rawProducts, setRawProducts] = useState(isDemo ? seedProducts : []);
  const [productsReady, setProductsReady] = useState(false);
  const [settings, setSettings] = useState(defaultSettings);
  const [fetched, setFetched] = useState({ key: "", list: [] });
  const [sessionOrders, setSessionOrders] = useState([]);
  const [fetchedReq, setFetchedReq] = useState({ key: "", list: [] });
  const [sessionReq, setSessionReq] = useState([]);
  const [wishlist, setWishlist] = useState(() => load("rb_wishlist_v1", []));

  useEffect(() => { save("rb_wishlist_v1", wishlist); }, [wishlist]);

  const ordersKey = user ? `${user.id}:${profile?.role || ""}` : "";

  const isAdminRole = profile?.role === "admin";
  const reloadProducts = useCallback((admin = false) => {
    return backend
      .listProducts({ admin })
      .then((list) => setRawProducts(list))
      .catch((e) => console.warn("Could not load products:", e.message))
      .finally(() => setProductsReady(true));
  }, []);

  useEffect(() => {
    reloadProducts();
    backend
      .getSettings()
      .then((s) => setSettings((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v != null)) })))
      .catch(() => {});
  }, [reloadProducts]);

  // What the admin has already seen, so only genuinely new things raise a notification.
  const seen = useRef({ orders: null, requests: null, stock: null });

  // Admin sees hidden products too, kept live (stock changes, edits from another device).
  useEffect(() => {
    if (!isAdminRole) return;
    seen.current.stock = null;
    return backend.watchProducts(
      { admin: true },
      (list) => {
        const before = seen.current.stock;
        if (before) {
          list.forEach((p) => {
            const was = before.get(p.id);
            if (was !== undefined && p.stock < was && p.stock <= LOW_STOCK) emitAdmin("stock", p);
          });
        }
        seen.current.stock = new Map(list.map((p) => [p.id, p.stock]));
        setRawProducts(list);
        setProductsReady(true);
      },
      (e) => console.warn("Live products stopped:", e.message)
    );
  }, [isAdminRole]);

  // Orders visible to whoever is signed in (own orders, or all for admins) — live.
  const [live, setLive] = useState({ key: "", on: false });
  useEffect(() => {
    if (!ordersKey) return;
    seen.current.orders = null;
    seen.current.requests = null;
    return backend.watchOrders(
      { uid: user?.id, admin: isAdminRole },
      (list) => {
        if (isAdminRole) {
          const before = seen.current.orders;
          if (before) list.filter((o) => !before.has(o.id)).forEach((o) => emitAdmin("order", o));
          else emitAdmin("baseline-orders", list);
          seen.current.orders = new Set(list.map((o) => o.id));
        }
        setFetched({ key: ordersKey, list });
        setLive({ key: ordersKey, on: true });
      },
      (e) => {
        console.warn("Live orders stopped:", e.message);
        setLive({ key: ordersKey, on: false });
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordersKey]);

  // Custom requests visible to whoever is signed in (own, or all for admins) — live.
  useEffect(() => {
    if (!ordersKey) return;
    return backend.watchRequests(
      { uid: user?.id, admin: isAdminRole },
      (list) => {
        if (isAdminRole) {
          const before = seen.current.requests;
          if (before) list.filter((r) => !before.has(r.id)).forEach((r) => emitAdmin("request", r));
          else emitAdmin("baseline-requests", list);
          seen.current.requests = new Set(list.map((r) => r.id));
        }
        setFetchedReq({ key: ordersKey, list });
      },
      (e) => console.warn("Live requests stopped:", e.message)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordersKey]);

  const requests = useMemo(() => {
    const list = fetchedReq.key === ordersKey ? fetchedReq.list : [];
    const ids = new Set(list.map((r) => r.id));
    return [...sessionReq.filter((r) => !ids.has(r.id)), ...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [fetchedReq, ordersKey, sessionReq]);

  const addRequest = useCallback(
    async (req) => {
      const full = { ...req, status: "new", userId: user?.id || null };
      await backend.createRequest(full);
      setSessionReq((prev) => [full, ...prev]);
      return full;
    },
    [user?.id]
  );

  const updateRequest = useCallback(async (id, patch) => {
    await backend.updateRequest(id, patch);
    const fn = (list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setFetchedReq((f) => ({ ...f, list: fn(f.list) }));
    setSessionReq(fn);
  }, []);

  const deleteRequest = useCallback(async (id) => {
    await backend.deleteRequest(id);
    const fn = (list) => list.filter((r) => r.id !== id);
    setFetchedReq((f) => ({ ...f, list: fn(f.list) }));
    setSessionReq(fn);
  }, []);

  const orders = useMemo(() => {
    const fetchedList = fetched.key === ordersKey ? fetched.list : [];
    const ids = new Set(fetchedList.map((o) => o.id));
    return [...sessionOrders.filter((o) => !ids.has(o.id)), ...fetchedList].sort((a, b) => b.createdAt - a.createdAt);
  }, [fetched, ordersKey, sessionOrders]);

  const allProducts = useMemo(
    () => rawProducts.map((p) => ({ ...p, image: resolveImage(p) })),
    [rawProducts]
  );
  const products = useMemo(() => allProducts.filter((p) => p.active !== false), [allProducts]);
  const getProduct = useCallback((id) => allProducts.find((p) => p.id === Number(id)), [allProducts]);

  const upsertProduct = useCallback(async (product) => {
    const saved = await backend.saveProduct(product);
    setRawProducts((prev) =>
      prev.some((p) => p.id === saved.id) ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
    );
    return saved;
  }, []);

  const deleteProduct = useCallback(async (id) => {
    await backend.deleteProduct(id);
    setRawProducts((prev) => prev.filter((p) => p.id !== id));
    setWishlist((prev) => prev.filter((w) => w !== id));
  }, []);

  const patchOrders = (fn) => {
    setFetched((f) => ({ ...f, list: fn(f.list) }));
    setSessionOrders(fn);
  };

  const addOrder = useCallback(
    async (order) => {
      const full = { ...order, userId: user?.id || null };
      setSessionOrders((prev) => [full, ...prev]);
      await backend.createOrder(full);
    },
    [user?.id]
  );

  // Stock is reserved when an order is confirmed/delivered and returned if it's cancelled.
  const COMMITTED = ["confirmed", "delivered"];
  const updateOrder = useCallback(
    async (id, patch) => {
      const order = [...fetched.list, ...sessionOrders].find((o) => o.id === id);
      await backend.updateOrder(id, patch);
      patchOrders((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));
      if (!order || !patch.status) return;
      const was = COMMITTED.includes(order.status);
      const now = COMMITTED.includes(patch.status);
      if (was === now) return;
      const sign = now ? -1 : 1;
      for (const item of order.items) {
        const p = rawProducts.find((x) => x.id === item.id);
        if (!p) continue;
        const stock = Math.max(0, (Number(p.stock) || 0) + sign * item.qty);
        const saved = await backend.saveProduct({ id: p.id, stock });
        setRawProducts((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fetched, sessionOrders, rawProducts]
  );

  const deleteOrder = useCallback(async (id) => {
    await backend.deleteOrder(id);
    patchOrders((list) => list.filter((o) => o.id !== id));
  }, []);

  // Demo-mode-only helpers (backup/restore/reset).
  const resetProducts = useCallback(async () => setRawProducts(await backend.resetProducts()), []);
  const importCatalog = useCallback(async () => {
    await backend.importCatalog();
    await reloadProducts(true);
  }, [reloadProducts]);
  const replaceProducts = useCallback(async (list) => {
    await backend.replaceProducts(list);
    setRawProducts(list);
  }, []);
  const replaceOrders = useCallback(async (list) => {
    await backend.replaceOrders(list);
    setFetched((f) => ({ ...f, list }));
    setSessionOrders([]);
  }, []);

  const updateSettings = useCallback(async (patch) => {
    const next = { ...settings, ...patch };
    await backend.saveSettings(next);
    setSettings(next);
  }, [settings]);

  const toggleWishlist = useCallback(
    (id) => setWishlist((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id])),
    []
  );
  const isWished = useCallback((id) => wishlist.includes(id), [wishlist]);

  const value = {
    isLive: live.on && live.key === ordersKey,
    ordersLoaded: fetched.key === ordersKey,
    requestsLoaded: fetchedReq.key === ordersKey,
    requests,
    addRequest,
    updateRequest,
    deleteRequest,
    products,
    productsReady,
    allProducts,
    getProduct,
    upsertProduct,
    deleteProduct,
    resetProducts,
    importCatalog,
    replaceProducts,
    orders,
    addOrder,
    updateOrder,
    deleteOrder,
    replaceOrders,
    wishlist,
    toggleWishlist,
    isWished,
    settings,
    updateSettings,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};
