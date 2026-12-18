// src/components/CartDrawer.jsx
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useStore } from "../context/contexts";
import { categoryLabel } from "../data/products";
import { money } from "../lib/util";
import { BagIcon, CloseIcon, WhatsAppIcon } from "./Icons";
import QtyStepper from "./QtyStepper";

const CartDrawer = () => {
  const { cart, count, removeFromCart, updateQuantity, subtotal, isCartOpen, closeCart } = useCart();
  const { getProduct, settings } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("menu-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("menu-open");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCartOpen]);

  return (
    <>
      <div className={`drawer-scrim ${isCartOpen ? "is-open" : ""}`} onClick={closeCart} aria-hidden="true" />
      <aside className={`drawer ${isCartOpen ? "is-open" : ""}`} aria-hidden={!isCartOpen} aria-label="Shopping bag">
        <header className="drawer-head">
          <h2>
            Your bag <sup>{count}</sup>
          </h2>
          <button className="icon-btn" onClick={closeCart} aria-label="Close bag">
            <CloseIcon />
          </button>
        </header>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><BagIcon size={26} /></span>
              <p>Your bag is empty.</p>
              <Link to="/shop" className="btn btn--sm" onClick={closeCart}>
                <span>Start shopping</span>
              </Link>
            </div>
          ) : (
            cart.map((item, i) => {
              const p = getProduct(item.id);
              const image = p?.image || item.image;
              const max = p ? Math.max(1, p.stock) : 99;
              return (
                <div className="line-item" key={item.id} style={{ "--i": i }}>
                  <Link to={`/product/${item.id}`} onClick={closeCart} className="line-thumb">
                    {image && <img src={image} alt="" />}
                  </Link>
                  <div className="line-info">
                    <p className="pcard-cat">{categoryLabel(item.category)}</p>
                    <Link to={`/product/${item.id}`} onClick={closeCart} className="line-name">
                      {item.name}
                    </Link>
                    <div className="line-controls">
                      <QtyStepper
                        small
                        value={item.quantity}
                        min={0}
                        max={max}
                        onChange={(q) => updateQuantity(item.id, q, max)}
                      />
                      <button className="text-btn" onClick={() => removeFromCart(item.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <span className="line-price">{money(item.price * item.quantity)}</span>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <footer className="drawer-foot">
            <div className="sum-row sum-row--total">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>
            <p className="fine">{settings.deliveryNote}</p>
            <Link to="/checkout" className="btn btn--wa btn--full" onClick={closeCart}>
              <WhatsAppIcon size={17} />
              <span>Checkout via WhatsApp</span>
            </Link>
            <Link to="/cart" className="btn btn--ghost btn--full" onClick={closeCart}>
              <span>View bag</span>
            </Link>
          </footer>
        )}
      </aside>
    </>
  );
};

export default CartDrawer;
