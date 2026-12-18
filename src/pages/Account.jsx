// src/pages/Account.jsx — profile + order history for signed-in customers.
import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth, useStore, useToast } from "../context/contexts";
import { useCart } from "../context/contexts";
import { buildOrderMessage, fmtDate, money, whatsappLink } from "../lib/util";
import { BagIcon, ChevronIcon, LogoutIcon, PlusIcon, ReceiptIcon, ShareIcon, WhatsAppIcon } from "../Components/Icons";
import { useInstall } from "../lib/useInstall";

const STATUS = {
  pending: { label: "Awaiting confirmation", glyph: "◷" },
  confirmed: { label: "Confirmed", glyph: "●" },
  delivered: { label: "Delivered", glyph: "✓" },
  cancelled: { label: "Cancelled", glyph: "✕" },
};

export const OrderStatus = ({ status }) => (
  <span className={`ostatus ostatus--${status}`}>
    <i aria-hidden="true">{STATUS[status]?.glyph}</i>
    {STATUS[status]?.label || status}
  </span>
);

const OrderRow = ({ order }) => {
  const [open, setOpen] = useState(false);
  const { getProduct, settings } = useStore();
  const { addToCart } = useCart();
  const toast = useToast();
  const count = order.items.reduce((s, i) => s + i.qty, 0);

  const reorder = () => {
    let added = 0;
    order.items.forEach((i) => {
      const p = getProduct(i.id);
      if (p && p.active !== false && p.stock > 0) {
        addToCart(p, i.qty, { open: false });
        added++;
      }
    });
    toast(added ? { title: "Added to your bag", link: { to: "/cart", label: "View bag" } } : { title: "These pieces are no longer available" });
  };

  return (
    <li className={`orow ${open ? "is-open" : ""}`}>
      <button className="orow-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="orow-thumbs">
          {order.items.slice(0, 3).map((i) => {
            const p = getProduct(i.id);
            return p?.image ? <img key={i.id} src={p.image} alt="" /> : <span key={i.id} className="orow-ph" />;
          })}
        </span>
        <span className="orow-main">
          <strong>Order {order.id}</strong>
          <small>{fmtDate(order.createdAt)} · {count} {count === 1 ? "item" : "items"}</small>
        </span>
        <OrderStatus status={order.status} />
        <span className="orow-total">{money(order.subtotal)}</span>
        <ChevronIcon size={18} className="orow-chev" />
      </button>
      {open && (
        <div className="orow-body">
          <ul className="summary-items">
            {order.items.map((i) => (
              <li key={i.id}>
                <span className="qty-tag">{i.qty}×</span>
                <Link to={`/product/${i.id}`} className="summary-name">{i.name}</Link>
                <span>{money(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="fine">
            {order.customer.method === "pickup" ? "Pickup" : `Delivery${order.customer.area ? ` · ${order.customer.area}` : ""}`}
            {order.customer.note ? ` · “${order.customer.note}”` : ""}
          </p>
          <div className="orow-actions">
            <button className="btn btn--sm" onClick={reorder}><BagIcon size={15} /><span>Order again</span></button>
            <a
              className="btn btn--ghost btn--sm"
              href={whatsappLink(settings.whatsapp, order.status === "pending" ? buildOrderMessage(order) : `Hello! I have a question about my order ${order.id}.`)}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon size={15} />
              <span>{order.status === "pending" ? "Resend on WhatsApp" : "Ask about this order"}</span>
            </a>
          </div>
        </div>
      )}
    </li>
  );
};

const REQ_STATUS = {
  new: "Received",
  quoted: "Quote sent",
  "in-progress": "Being made",
  completed: "Completed",
  declined: "Declined",
};

const Account = () => {
  const { user, profile, ready, signOut, updateProfile, isAdmin } = useAuth();
  const { orders, requests } = useStore();
  const toast = useToast();
  const { installed, canPrompt, ios, install } = useInstall();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "" });

  if (!ready) return <div className="wrap page-pad"><p className="muted">Loading your account…</p></div>;
  if (!user) return <Navigate to="/account/login?next=/account" replace />;

  const mine = orders.filter((o) => o.userId === user.id);
  const spent = mine.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.subtotal, 0);
  const first = (profile?.name || "").split(" ")[0];

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name: form.name.trim(), phone: form.phone.trim() });
      toast({ title: "Details saved" });
      setEdit(false);
    } catch (err) {
      toast({ title: "Couldn't save", text: err.message });
    }
  };

  return (
    <div className="wrap page-pad account">
      <header className="page-head account-head">
        <div>
          <p className="eyebrow load-in">My account</p>
          <h1 className="h1 h1--page">
            <span className="line-mask"><span>Hello{first ? <>, <em>{first}</em></> : ""}</span></span>
          </h1>
        </div>
        <div className="account-head-actions">
          {isAdmin && <Link to="/admin" className="btn btn--ghost btn--sm"><span>Admin dashboard</span></Link>}
          <button className="btn btn--ghost btn--sm" onClick={signOut}><LogoutIcon size={15} /><span>Log out</span></button>
        </div>
      </header>

      <div className="account-layout">
        <aside className="account-side" data-reveal>
          <div className="summary">
            <h2 className="h3">Your details</h2>
            {edit ? (
              <form className="auth-form" onSubmit={saveProfile}>
                <label className="field"><span className="field-label">Name</span><input maxLength={80} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
                <label className="field"><span className="field-label">Phone / WhatsApp</span><input type="tel" maxLength={30} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></label>
                <div className="buy-row">
                  <button type="button" className="btn btn--ghost btn--sm btn--grow" onClick={() => setEdit(false)}><span>Cancel</span></button>
                  <button className="btn btn--sm btn--grow"><span>Save</span></button>
                </div>
              </form>
            ) : (
              <>
                <dl className="details">
                  <dt>Name</dt><dd>{profile?.name || "—"}</dd>
                  <dt>Email</dt><dd>{profile?.email || user.email}</dd>
                  <dt>Phone</dt><dd>{profile?.phone || "—"}</dd>
                </dl>
                <button className="text-btn" onClick={() => { setForm({ name: profile?.name || "", phone: profile?.phone || "" }); setEdit(true); }}>
                  Edit details
                </button>
              </>
            )}
          </div>
          {!installed && (canPrompt || ios) && (
            <div className="summary install-card">
              <img src="/icons/icon-192.png" alt="" width="48" height="48" />
              <div>
                <strong>Install the app</strong>
                {canPrompt ? (
                  <span>Open Royal Bloom from your home screen, like any app.</span>
                ) : (
                  <span>Tap <ShareIcon size={13} /> Share, then <PlusIcon size={13} /> Add to Home Screen.</span>
                )}
              </div>
              {canPrompt && (
                <button className="btn btn--sm" onClick={install}><span>Install</span></button>
              )}
            </div>
          )}
          <div className="account-stats">
            <div><strong>{mine.length}</strong><span>Orders</span></div>
            <div><strong>{money(spent)}</strong><span>Spent</span></div>
          </div>
        </aside>

        <section className="account-orders" data-reveal style={{ "--d": "120ms" }}>
          <div className="sec-head">
            <div>
              <p className="eyebrow">History</p>
              <h2 className="h2">Your orders</h2>
            </div>
          </div>
          {mine.length === 0 ? (
            <div className="empty-state empty-state--page">
              <span className="empty-icon"><ReceiptIcon size={24} /></span>
              <p>No orders yet. Orders you place while logged in will appear here.</p>
              <Link to="/shop" className="btn btn--sm"><span>Start shopping</span></Link>
            </div>
          ) : (
            <ul className="orows">
              {mine.map((o) => <OrderRow key={o.id} order={o} />)}
            </ul>
          )}

          <div className="sec-head" style={{ marginTop: 40 }}>
            <div>
              <p className="eyebrow">Made for you</p>
              <h2 className="h2">Custom requests</h2>
            </div>
            <Link to="/custom" className="text-link">New request →</Link>
          </div>
          {requests.filter((r) => r.userId === user.id).length === 0 ? (
            <div className="empty-state empty-state--page">
              <p>Want something one of a kind? Tell us your idea and we'll quote on WhatsApp.</p>
              <Link to="/custom" className="btn btn--sm"><span>Request a custom piece</span></Link>
            </div>
          ) : (
            <ul className="req-list">
              {requests.filter((r) => r.userId === user.id).map((r) => (
                <li key={r.id} className="req-item">
                  {r.photos?.[0] ? <img src={r.photos[0]} alt="" /> : <span className="req-ph" />}
                  <div>
                    <strong>{r.type}{r.quantity > 1 ? ` × ${r.quantity}` : ""}</strong>
                    <small>{r.id} · {fmtDate(r.createdAt, false)}</small>
                    {r.adminNote && <p>“{r.adminNote}”</p>}
                  </div>
                  <span className={`rstatus rstatus--${r.status}`}>{REQ_STATUS[r.status] || r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default Account;
