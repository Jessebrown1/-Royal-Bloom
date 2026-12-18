// src/pages/Checkout.jsx — collects details, records the order and opens WhatsApp.
import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useAuth, useStore, useToast } from "../context/contexts";
import { buildOrderMessage, digitsOnly, money, newOrderId, whatsappLink } from "../lib/util";
import { CheckIcon, UserIcon, WhatsAppIcon } from "../Components/Icons";

const Field = ({ label, children, hint }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint && <small className="field-hint">{hint}</small>}
  </label>
);

const Checkout = () => {
  const { profile, ready } = useAuth();
  if (!ready) return null;
  // Re-mount when the signed-in account changes so its details pre-fill the form.
  return <CheckoutForm key={profile?.id || "guest"} profile={profile} />;
};

const CheckoutForm = ({ profile }) => {
  const { cart, subtotal, clearCart } = useCart();
  const { getProduct, settings, addOrder } = useStore();
  const toast = useToast();
  const [form, setForm] = useState({
    name: profile?.name || "",
    phone: profile?.phone || "",
    method: "delivery",
    area: "",
    address: "",
    note: "",
  });
  const [error, setError] = useState("");
  const [placedId, setPlacedId] = useState(null);

  if (placedId) return <Navigate to={`/order/${placedId}`} replace />;
  if (cart.length === 0) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (digitsOnly(form.phone).length < 9) {
      setError("Please enter a valid phone number so we can reach you.");
      return;
    }
    if (form.method === "delivery" && !form.area.trim()) {
      setError("Please tell us your area or city for delivery.");
      return;
    }
    setError("");

    const order = {
      id: newOrderId(),
      createdAt: Date.now(),
      status: "pending",
      customer: { ...form, name: form.name.trim(), phone: form.phone.trim() },
      items: cart.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.quantity })),
      subtotal,
    };
    addOrder(order).catch(() =>
      toast({ title: "Order sent to WhatsApp", text: "But we couldn't save it to your order history." })
    );

    const url = whatsappLink(settings.whatsapp, buildOrderMessage(order));
    // Open WhatsApp in a new tab; if the browser blocks pop-ups, go there directly.
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    setPlacedId(order.id);
    clearCart();
    if (!win) window.location.href = url;
  };

  return (
    <div className="wrap page-pad">
      <header className="page-head">
        <nav className="crumbs load-in">
          <Link to="/cart">Bag</Link><span>/</span><span>Checkout</span>
        </nav>
        <h1 className="h1 h1--page">
          <span className="line-mask"><span>Checkout</span></span>
        </h1>
      </header>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit} data-reveal>
          {!profile && (
            <div className="guest-note">
              <UserIcon size={18} />
              <span>
                <Link to="/account/login?next=/checkout">Log in</Link> or{" "}
                <Link to="/account/register?next=/checkout">create an account</Link> to keep track of this order.
                You can also continue as a guest.
              </span>
            </div>
          )}
          <div className="steps">
            <span className="step is-on"><b>1</b> Your details</span>
            <span className="step-line" />
            <span className="step"><b>2</b> Confirm on WhatsApp</span>
          </div>

          <fieldset>
            <legend>Contact</legend>
            <div className="field-grid">
              <Field label="Full name">
                <input required maxLength={80} value={form.name} onChange={set("name")} autoComplete="name" placeholder="Ama Mensah" />
              </Field>
              <Field label="Phone / WhatsApp">
                <input required type="tel" maxLength={30} value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="+233 …" />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>How would you like to receive it?</legend>
            <div className="choice-grid">
              {[
                { id: "delivery", title: "Delivery", text: "Fee confirmed on WhatsApp" },
                { id: "pickup", title: "Pickup", text: "We'll share the pickup details" },
              ].map((m) => (
                <label key={m.id} className={`choice ${form.method === m.id ? "is-on" : ""}`}>
                  <input type="radio" name="method" value={m.id} checked={form.method === m.id} onChange={set("method")} />
                  <span className="choice-dot"><CheckIcon size={12} /></span>
                  <span>
                    <strong>{m.title}</strong>
                    <small>{m.text}</small>
                  </span>
                </label>
              ))}
            </div>
            {form.method === "delivery" && (
              <div className="field-grid">
                <Field label="Area / City">
                  <input maxLength={100} value={form.area} onChange={set("area")} placeholder="e.g. East Legon, Accra" />
                </Field>
                <Field label="Address or landmark" hint="Optional">
                  <input maxLength={200} value={form.address} onChange={set("address")} autoComplete="street-address" />
                </Field>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend>Anything else?</legend>
            <Field label="Order note" hint="Sizing, colours, gift message…">
              <textarea rows="3" maxLength={500} value={form.note} onChange={set("note")} />
            </Field>
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn--wa btn--full btn--lg">
            <WhatsAppIcon size={18} />
            <span>Send order on WhatsApp — {money(subtotal)}</span>
          </button>
          <p className="fine center">
            WhatsApp opens with your order already written. Just press send — we'll
            confirm availability, delivery and payment with you there.
          </p>
        </form>

        <aside className="summary summary--sticky" data-reveal style={{ "--d": "120ms" }}>
          <h2 className="h3">Your order</h2>
          <ul className="summary-items">
            {cart.map((i) => {
              const p = getProduct(i.id);
              return (
                <li key={i.id}>
                  <span className="line-thumb">
                    {p?.image && <img src={p.image} alt="" />}
                    <b>{i.quantity}</b>
                  </span>
                  <span className="summary-name">{i.name}</span>
                  <span>{money(i.price * i.quantity)}</span>
                </li>
              );
            })}
          </ul>
          <div className="sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="sum-row muted"><span>Delivery</span><span>On WhatsApp</span></div>
          <div className="sum-row sum-row--total"><span>Total</span><span>{money(subtotal)}</span></div>
          <p className="fine">{settings.deliveryNote}</p>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
