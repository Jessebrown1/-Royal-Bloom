// src/admin/Settings.jsx — WhatsApp number, store text and data backup.
import React, { useState } from "react";
import { useStore, useToast } from "../context/contexts";
import { digitsOnly, downloadFile, whatsappLink } from "../lib/util";
import { DownloadIcon, PaletteIcon, WhatsAppIcon } from "../Components/Icons";
import { LocalDataNote } from "./shared";
import { isDemo } from "../lib/backend";

const Settings = ({ onAppearance }) => {
  const { settings, updateSettings, allProducts, orders, replaceProducts, replaceOrders, resetProducts } = useStore();
  const toast = useToast();
  const [f, setF] = useState(settings);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const number = digitsOnly(f.whatsapp);

  const save = async (e) => {
    e.preventDefault();
    try {
      await updateSettings({ ...f, whatsapp: number });
      toast({ title: "Settings saved" });
    } catch (err) {
      toast({ title: "Couldn't save settings", text: err.message });
    }
  };

  const backup = () => {
    const raw = allProducts.map((p) => (p.imageKey ? { ...p, image: undefined } : p));
    downloadFile(
      `royal-bloom-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ products: raw, orders, settings }, null, 2),
      "application/json"
    );
  };

  const restore = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.products) || !Array.isArray(data.orders)) throw new Error("bad file");
      if (!window.confirm("Replace all current products, orders and settings with this backup?")) return;
      await replaceProducts(data.products);
      await replaceOrders(data.orders);
      if (data.settings) {
        await updateSettings(data.settings);
        setF((p) => ({ ...p, ...data.settings }));
      }
      toast({ title: "Backup restored" });
    } catch {
      toast({ title: "That file isn't a valid backup" });
    }
  };

  return (
    <div className="ad-stack ad-narrow">
      <LocalDataNote />

      <section className="ad-card ad-ap-card">
        <div className="ad-card-head">
          <div>
            <h2>Dashboard appearance</h2>
            <p className="ad-muted">Accent colour, light or dark, density, corners and effects — saved to your account.</p>
          </div>
          <button type="button" className="btn btn--sm" onClick={onAppearance}><PaletteIcon size={15} /><span>Customize</span></button>
        </div>
      </section>

      <form className="ad-card" onSubmit={save}>
        <div className="ad-card-head"><h2>Store</h2></div>
        <label className="ad-field">
          <span>WhatsApp number for orders</span>
          <input className="ad-input" value={f.whatsapp} onChange={set("whatsapp")} placeholder="e.g. 233241234567" inputMode="tel" maxLength={20} />
          <small className="ad-muted">
            International format, no + or spaces. {number ? "" : "Until this is set, checkout lets customers pick the chat themselves."}
          </small>
        </label>
        {number && (
          <a className="ad-link" href={whatsappLink(number, "Test message from the Royal Bloom admin")} target="_blank" rel="noreferrer">
            <WhatsAppIcon size={14} /> Send a test message
          </a>
        )}
        <label className="ad-field">
          <span>Announcement bar</span>
          <input className="ad-input" value={f.announcement} onChange={set("announcement")} placeholder="Leave empty to hide" maxLength={140} />
        </label>
        <label className="ad-field">
          <span>Delivery note (shown in bag and checkout)</span>
          <textarea className="ad-input" rows="2" maxLength={240} value={f.deliveryNote} onChange={set("deliveryNote")} />
        </label>
        <div className="ad-form-foot"><button className="btn btn--sm"><span>Save settings</span></button></div>
      </form>

      {isDemo && (
        <>
      <section className="ad-card">
        <div className="ad-card-head"><h2>Data</h2></div>
        <p className="ad-muted">Download a backup before clearing your browser or moving to another device.</p>
        <div className="ad-btn-row">
          <button className="btn btn--ghost btn--sm" onClick={backup}><DownloadIcon size={15} /><span>Download backup</span></button>
          <label className="btn btn--ghost btn--sm">
            <input type="file" accept="application/json" hidden onChange={restore} />
            <span>Restore backup</span>
          </label>
        </div>
      </section>

      <section className="ad-card ad-card--danger">
        <div className="ad-card-head"><h2>Danger zone</h2></div>
        <div className="ad-danger-row">
          <div><strong>Reset catalog</strong><p className="ad-muted">Restore the original 8 products. Your edits and added products are lost.</p></div>
          <button
            className="btn btn--danger btn--sm"
            onClick={() => window.confirm("Reset the catalog to the original products?") && (resetProducts(), toast({ title: "Catalog reset" }))}
          >
            <span>Reset</span>
          </button>
        </div>
        <div className="ad-danger-row">
          <div><strong>Clear orders</strong><p className="ad-muted">Delete every order saved in this browser.</p></div>
          <button
            className="btn btn--danger btn--sm"
            onClick={() => window.confirm("Delete all orders? This can't be undone.") && (replaceOrders([]), toast({ title: "Orders cleared" }))}
          >
            <span>Clear</span>
          </button>
        </div>
      </section>
        </>
      )}
      {!isDemo && (
        <section className="ad-card">
          <div className="ad-card-head"><h2>Data</h2></div>
          <p className="ad-muted">
            Your store data lives in Firebase and syncs across devices. Firebase’s free (Spark) plan
            includes 50,000 reads and 20,000 writes a day — plenty for a growing store. Export orders as CSV
            from the Orders page for your own records.
          </p>
        </section>
      )}
    </div>
  );
};

export default Settings;
