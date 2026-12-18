// src/config.js — store-wide settings.
export const STORE = {
  name: "Kim's Royal Bloom",
  currency: "₵",

  // WhatsApp number that receives orders, international format, digits only
  // (e.g. 233241234567). Admin → Settings can change it later.
  whatsapp: "233249990088",

  // DEMO MODE ONLY (before Firebase is connected): accounts created with these
  // emails get admin access in that browser. Once Firebase is connected this list
  // is ignored — admins are set in the database instead (see SETUP.md).
  demoAdminEmails: ["admin@royalbloom.test"],
};
