// src/admin/Products.jsx — catalog table + add/edit panel.
import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore, useToast } from "../context/contexts";
import { categories, categoryLabel } from "../data/products";
import { fileToDataUrl, money } from "../lib/util";
import { CloseIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon } from "../Components/Icons";

const empty = {
  name: "",
  category: categories[0].id,
  price: "",
  compareAt: "",
  stock: 10,
  badge: "",
  featured: false,
  active: true,
  description: "",
  image: "",
  imageKey: "",
};

const ProductForm = ({ initial, onClose }) => {
  const { upsertProduct } = useStore();
  const toast = useToast();
  const [f, setF] = useState(() => ({
    ...empty,
    ...initial,
    compareAt: initial?.compareAt ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) =>
    setF((p) => ({ ...p, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await fileToDataUrl(file);
      setF((p) => ({ ...p, image: url, imageKey: "" }));
    } catch {
      toast({ title: "Couldn't read that image", text: "Try a JPG or PNG." });
    }
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    const price = Number(f.price);
    const compareAt = f.compareAt === "" ? null : Number(f.compareAt);
    const product = {
      ...f,
      name: f.name.trim(),
      description: f.description.trim(),
      badge: f.badge.trim(),
      price,
      compareAt: compareAt && compareAt > price ? compareAt : null,
      stock: Math.max(0, Math.floor(Number(f.stock) || 0)),
    };
    delete product.image;
    if (!f.imageKey) {
      const img = (f.image || "").trim();
      if (img && !/^https:\/\//i.test(img) && !/^data:image\/(jpeg|png|webp);base64,/i.test(img)) {
        toast({ title: "Image link must start with https://", text: "Or upload a photo instead." });
        return;
      }
      product.image = img;
    }
    setBusy(true);
    try {
      await upsertProduct(product);
      toast({ title: initial?.id ? "Product updated" : "Product added", text: product.name });
      onClose();
    } catch (err) {
      toast({ title: "Couldn't save product", text: err.message });
      setBusy(false);
    }
  };

  return (
    <div className="ad-panel-wrap">
      <div className="ad-scrim is-on" onClick={onClose} />
      <form className="ad-panel" onSubmit={submit}>
        <header className="ad-panel-head">
          <h2>{initial?.id ? "Edit product" : "New product"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </header>

        <div className="ad-panel-body">
          <div className="ad-upload">
            <div className="ad-upload-preview">
              {f.image ? <img src={f.image} alt="" /> : <span>No image</span>}
            </div>
            <div className="ad-upload-ctl">
              <label className="btn btn--ghost btn--sm">
                <input type="file" accept="image/*" onChange={onFile} hidden />
                <span>{busy ? "Processing…" : "Upload photo"}</span>
              </label>
              <input
                className="ad-input"
                placeholder="…or paste an image URL"
                value={f.imageKey ? "" : f.image}
                onChange={(e) => setF((p) => ({ ...p, image: e.target.value, imageKey: "" }))}
              />
              <small className="ad-muted">Uploads are resized automatically.</small>
            </div>
          </div>

          <label className="ad-field">
            <span>Name</span>
            <input className="ad-input" required maxLength={120} value={f.name} onChange={set("name")} />
          </label>
          <div className="ad-field-row">
            <label className="ad-field">
              <span>Category</span>
              <select className="ad-input" value={f.category} onChange={set("category")}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <label className="ad-field">
              <span>Badge</span>
              <input className="ad-input" list="badges" maxLength={24} value={f.badge} onChange={set("badge")} placeholder="e.g. New" />
              <datalist id="badges"><option value="New" /><option value="Bestseller" /><option value="Limited" /></datalist>
            </label>
          </div>
          <div className="ad-field-row ad-field-row--3">
            <label className="ad-field">
              <span>Price (₵)</span>
              <input className="ad-input" type="number" min="0" step="0.01" required value={f.price} onChange={set("price")} />
            </label>
            <label className="ad-field">
              <span>Compare-at (₵)</span>
              <input className="ad-input" type="number" min="0" step="0.01" value={f.compareAt} onChange={set("compareAt")} placeholder="Optional" />
            </label>
            <label className="ad-field">
              <span>Stock</span>
              <input className="ad-input" type="number" min="0" step="1" value={f.stock} onChange={set("stock")} />
            </label>
          </div>
          <label className="ad-field">
            <span>Description</span>
            <textarea className="ad-input" rows="4" maxLength={1500} value={f.description} onChange={set("description")} />
          </label>
          <div className="ad-toggles">
            <label className="switch">
              <input type="checkbox" checked={f.active} onChange={set("active")} />
              <span className="switch-ui" /> Visible in store
            </label>
            <label className="switch">
              <input type="checkbox" checked={f.featured} onChange={set("featured")} />
              <span className="switch-ui" /> Featured on home page
            </label>
          </div>
        </div>

        <footer className="ad-panel-foot">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}><span>Cancel</span></button>
          <button className="btn btn--sm" disabled={busy}><span>{initial?.id ? "Save changes" : "Add product"}</span></button>
        </footer>
      </form>
    </div>
  );
};

const Products = () => {
  const { allProducts, deleteProduct, upsertProduct, importCatalog, productsReady } = useStore();
  const [importing, setImporting] = useState(false);
  const doImport = async () => {
    setImporting(true);
    try {
      await importCatalog();
      toast({ title: "Starting catalog imported", text: "8 pieces added to your store." });
    } catch (err) {
      toast({ title: "Couldn't import", text: err.message });
    }
    setImporting(false);
  };
  const toast = useToast();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(() => (params.get("new") ? {} : null));
  const closeEditor = () => {
    setEditing(null);
    if (params.get("new")) setParams({}, { replace: true });
  };

  const list = allProducts
    .filter((p) => cat === "all" || p.category === cat)
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || String(p.id) === q);

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”? This can't be undone.`)) return;
    try {
      await deleteProduct(p.id);
      toast({ title: "Product deleted", text: p.name });
    } catch (err) {
      toast({ title: "Couldn't delete product", text: err.message });
    }
  };

  return (
    <div className="ad-stack">
      {productsReady && allProducts.length === 0 && (
        <div className="ad-card ad-import">
          <div>
            <h2>Your catalog is empty</h2>
            <p className="ad-muted">Load the 8 starting pieces (with their photos) to get going, then edit or add your own.</p>
          </div>
          <button className="btn btn--sm" onClick={doImport} disabled={importing}>
            <span>{importing ? "Importing…" : "Import starting catalog"}</span>
          </button>
        </div>
      )}
      <div className="ad-toolbar">
        <label className="ad-search">
          <SearchIcon size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" />
        </label>
        <select className="ad-input ad-input--auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <button className="btn btn--sm ad-toolbar-end" onClick={() => setEditing({})}>
          <PlusIcon size={15} /><span>Add product</span>
        </button>
      </div>

      <div className="ad-card ad-card--flush">
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th className="num">Price</th>
                <th className="num">Stock</th>
                <th>Status</th>
                <th>Featured</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="ad-prod">
                      {p.image ? <img src={p.image} alt="" className="ad-thumb" /> : <span className="ad-thumb" />}
                      <div><strong>{p.name}</strong><small>#{p.id}{p.badge ? ` · ${p.badge}` : ""}</small></div>
                    </div>
                  </td>
                  <td>{categoryLabel(p.category)}</td>
                  <td className="num">
                    {money(p.price)}
                    {p.compareAt > p.price && <small className="ad-strike">{money(p.compareAt)}</small>}
                  </td>
                  <td className="num">
                    <span className={`ad-stock ${p.stock <= 0 ? "is-out" : p.stock <= 3 ? "is-low" : ""}`}>{p.stock}</span>
                  </td>
                  <td>
                    <span className={`ad-dot ${p.active !== false ? "is-on" : ""}`}>
                      {p.active !== false ? "Visible" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <label className="switch switch--sm">
                      <input
                        type="checkbox"
                        checked={!!p.featured}
                        onChange={(e) => upsertProduct({ id: p.id, featured: e.target.checked }).catch((err) => toast({ title: "Couldn't update", text: err.message }))}
                        aria-label={`Feature ${p.name}`}
                      />
                      <span className="switch-ui" />
                    </label>
                  </td>
                  <td className="ad-actions">
                    <button className="icon-btn" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}><EditIcon size={16} /></button>
                    <button className="icon-btn icon-btn--danger" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}><TrashIcon size={16} /></button>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr><td colSpan="7" className="ad-empty">No products match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && <ProductForm initial={editing.id ? editing : null} onClose={closeEditor} />}
    </div>
  );
};

export default Products;
