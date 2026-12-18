// src/pages/Cart.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useStore } from "../context/contexts";
import { categoryLabel } from "../data/products";
import { money } from "../lib/util";
import QtyStepper from "../Components/QtyStepper";
import { BagIcon, WhatsAppIcon } from "../Components/Icons";

const Cart = () => {
  const { cart, count, subtotal, updateQuantity, removeFromCart } = useCart();
  const { getProduct, settings } = useStore();

  return (
    <div className="wrap page-pad">
      <header className="page-head">
        <p className="eyebrow load-in">{count} {count === 1 ? "item" : "items"}</p>
        <h1 className="h1 h1--page">
          <span className="line-mask"><span>Your <em>Bag</em></span></span>
        </h1>
      </header>

      {cart.length === 0 ? (
        <div className="empty-state empty-state--page">
          <span className="empty-icon"><BagIcon size={26} /></span>
          <p>Your bag is waiting for something beautiful.</p>
          <Link to="/shop" className="btn btn--sm"><span>Explore the collection</span></Link>
        </div>
      ) : (
        <div className="bag-layout">
          <div className="bag-table" data-reveal>
            <div className="bag-row bag-row--head">
              <span>Product</span>
              <span>Quantity</span>
              <span>Total</span>
            </div>
            {cart.map((item) => {
              const p = getProduct(item.id);
              const max = p ? Math.max(1, p.stock) : 99;
              return (
                <div className="bag-row" key={item.id}>
                  <div className="bag-prod">
                    <Link to={`/product/${item.id}`} className="line-thumb line-thumb--lg">
                      {(p?.image || item.image) && <img src={p?.image || item.image} alt="" />}
                    </Link>
                    <div>
                      <p className="pcard-cat">{categoryLabel(item.category)}</p>
                      <Link to={`/product/${item.id}`} className="line-name">{item.name}</Link>
                      <p className="muted small">{money(item.price)} each</p>
                      <button className="text-btn" onClick={() => removeFromCart(item.id)}>Remove</button>
                    </div>
                  </div>
                  <QtyStepper
                    small
                    value={item.quantity}
                    min={0}
                    max={max}
                    onChange={(q) => updateQuantity(item.id, q, max)}
                  />
                  <span className="line-price">{money(item.price * item.quantity)}</span>
                </div>
              );
            })}
          </div>

          <aside className="summary" data-reveal style={{ "--d": "120ms" }}>
            <h2 className="h3">Order summary</h2>
            <div className="sum-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="sum-row muted"><span>Delivery</span><span>Confirmed on WhatsApp</span></div>
            <div className="sum-row sum-row--total"><span>Total</span><span>{money(subtotal)}</span></div>
            <p className="fine">{settings.deliveryNote}</p>
            <Link to="/checkout" className="btn btn--wa btn--full">
              <WhatsAppIcon size={17} />
              <span>Checkout via WhatsApp</span>
            </Link>
            <Link to="/shop" className="text-link center">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;
