// src/Components/QuickView.jsx — product preview modal.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useStore } from "../context/contexts";
import { categoryLabel } from "../data/products";
import { CloseIcon, HeartIcon } from "./Icons";
import QtyStepper from "./QtyStepper";
import { PriceTag, ProductBadges } from "./ProductCard";

const QuickView = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { isWished, toggleWishlist } = useStore();
  const [qty, setQty] = useState(1);
  const [closing, setClosing] = useState(false);
  const soldOut = product.stock <= 0;

  const close = () => {
    setClosing(true);
    setTimeout(onClose, 350);
  };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("menu-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("menu-open");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div className={`modal ${closing ? "is-closing" : ""}`}>
      <div className="modal-scrim" onClick={close} />
      <div className="modal-card quickview" role="dialog" aria-label={product.name}>
        <button className="icon-btn modal-x" onClick={close} aria-label="Close">
          <CloseIcon />
        </button>
        <div className="quickview-media">
          <img src={product.image} alt={product.name} />
          <ProductBadges product={product} />
        </div>
        <div className="quickview-info">
          <p className="eyebrow">{categoryLabel(product.category)}</p>
          <h2 className="h2">{product.name}</h2>
          <PriceTag price={product.price} compareAt={product.compareAt} />
          <p className="quickview-desc">{product.description}</p>
          <div className="buy-row">
            <QtyStepper value={qty} onChange={setQty} max={Math.max(1, product.stock)} disabled={soldOut} />
            <button
              className="btn btn--grow"
              disabled={soldOut}
              onClick={() => {
                addToCart(product, qty);
                close();
              }}
            >
              <span>{soldOut ? "Sold out" : "Add to bag"}</span>
            </button>
            <button
              className={`icon-btn icon-btn--ring ${isWished(product.id) ? "is-on" : ""}`}
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              <HeartIcon filled={isWished(product.id)} />
            </button>
          </div>
          <Link to={`/product/${product.id}`} className="text-link" onClick={onClose}>
            View full details →
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default QuickView;
