// src/lib/util.js — storage, formatting, WhatsApp and image helpers.
import { STORE } from "../config";

export const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    console.warn(`Could not save "${key}" — browser storage may be full.`);
    return false;
  }
};

export const money = (n) => {
  const v = Number(n) || 0;
  return `${STORE.currency}${v.toLocaleString("en-US", {
    minimumFractionDigits: v % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export const fmtDate = (ts, withTime = true) =>
  new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });

// e.g. RB-M4K2-7QXP — time-based prefix plus 4 random characters (no look-alike letters).
export const newOrderId = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = crypto.getRandomValues(new Uint8Array(4));
  const tail = [...rand].map((b) => alphabet[b % alphabet.length]).join("");
  return `RB-${Date.now().toString(36).toUpperCase().slice(-4)}-${tail}`;
};

export const newRequestId = () => newOrderId().replace("RB-", "CR-");

export const buildRequestMessage = (r) => {
  const lines = [
    `Hello ${STORE.name}! I'd like a custom piece.`,
    "",
    `*Request ${r.id}*`,
    `Piece: ${r.type}${r.quantity > 1 ? ` × ${r.quantity}` : ""}`,
  ];
  if (r.occasion) lines.push(`Occasion: ${r.occasion}`);
  if (r.size) lines.push(`Size: ${r.size}`);
  if (r.colours?.length) lines.push(`Colours: ${r.colours.join(", ")}`);
  if (r.budget) lines.push(`Budget: ${r.budget}`);
  if (r.neededBy) lines.push(`Needed by: ${r.neededBy}`);
  lines.push("", r.details, "", `Name: ${r.contact.name}`, `Phone: ${r.contact.phone}`);
  if (r.photos?.length) lines.push("", `(${r.photos.length} inspiration photo${r.photos.length > 1 ? "s" : ""} attached to my request)`);
  lines.push("", "Please send me a quote. Thank you!");
  return lines.join("\n");
};

export const digitsOnly = (s) => (s || "").replace(/\D/g, "");

export const whatsappLink = (number, text) =>
  `https://wa.me/${digitsOnly(number)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const buildOrderMessage = (order) => {
  const lines = [
    `Hello ${STORE.name}! I'd like to place an order.`,
    "",
    `*Order ${order.id}*`,
    "",
    ...order.items.map(
      (i) => `• ${i.qty} × ${i.name} — ${money(i.price * i.qty)}`
    ),
    "",
    `*Subtotal: ${money(order.subtotal)}*`,
    "",
    "*My details*",
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Method: ${order.customer.method === "pickup" ? "Pickup" : "Delivery"}`,
  ];
  if (order.customer.method !== "pickup") {
    if (order.customer.area) lines.push(`Area / City: ${order.customer.area}`);
    if (order.customer.address) lines.push(`Address: ${order.customer.address}`);
  }
  if (order.customer.note) lines.push(`Note: ${order.customer.note}`);
  lines.push("", "Please confirm availability, delivery fee and payment. Thank you!");
  return lines.join("\n");
};

// Downscale an uploaded image so it fits comfortably in browser storage.
export const fileToDataUrl = (file, max = 900, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export const downloadFile = (name, content, type = "text/plain") => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
