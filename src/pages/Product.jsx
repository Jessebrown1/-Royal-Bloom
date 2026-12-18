// src/pages/Product.jsx
import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useStore, useToast } from "../context/contexts";
import { categories, categoryLabel } from "../data/products";
import ProductCard, { PriceTag, ProductBadges } from "../Components/ProductCard";
import QtyStepper from "../Components/QtyStepper";
import { HeartIcon, ShareIcon, WhatsAppIcon } from "../Components/Icons";
import NotFound from "./NotFound";
import { SkeletonProduct } from "../Components/Skeleton";

const Accordion = ({ title, children, open }) => (
  <details className="acc" open={open}>
    <summary>{title}</summary>
    <div className="acc-body">{children}</div>
  </details>
);

const Product = () => {
  const { id } = useParams();
  const { getProduct, products, productsReady, isWished, toggleWishlist } = useStore();
  const { addToCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const product = getProduct(id);

  if (!product && !productsReady) return <SkeletonProduct />;
  if (!product || product.active === false) return <NotFound />;

  const soldOut = product.stock <= 0;
  const cat = categories.find((c) => c.id === product.category);
  const wished = isWished(product.id);
  const related = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => (b.category === product.category) - (a.category === product.category))
    .slice(0, 4);

  const zoom = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--zx", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--zy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast({ title: "Link copied", text: product.name });
      }
    } catch {
      /* share cancelled */
    }
  };

  const buyNow = () => {
    addToCart(product, qty, { open: false });
    navigate("/checkout");
  };

  return (
    <>
      <section className="pdp wrap">
        <div className="pdp-gallery">
          <div className="pdp-main" onPointerMove={zoom}>
            <img src={product.image} alt={product.name} />
            <ProductBadges product={product} />
          </div>
        </div>

        <div className="pdp-info">
          <nav className="crumbs load-in">
            <Link to="/shop">Shop</Link>
            <span>/</span>
            {cat ? <Link to={`/shop?c=${cat.id}`}>{cat.label}</Link> : <span>{product.category}</span>}
          </nav>

          <h1 className="h1 h1--pdp">
            <span className="line-mask"><span>{product.name}</span></span>
          </h1>

          <div className="pdp-price load-in" style={{ "--d": "300ms" }}>
            <PriceTag price={product.price} compareAt={product.compareAt} />
            <span className={`stock ${soldOut ? "stock--out" : product.stock <= 3 ? "stock--low" : ""}`}>
              <i />
              {soldOut ? "Sold out" : product.stock <= 3 ? `Only ${product.stock} left` : "In stock"}
            </span>
          </div>

          <p className="pdp-desc load-in" style={{ "--d": "380ms" }}>{product.description}</p>

          <div className="pdp-buy load-in" style={{ "--d": "460ms" }}>
            <div className="buy-row">
              <QtyStepper value={qty} onChange={setQty} max={Math.max(1, product.stock)} disabled={soldOut} />
              <button className="btn btn--grow" disabled={soldOut} onClick={() => addToCart(product, qty)}>
                <span>{soldOut ? "Sold out" : "Add to bag"}</span>
              </button>
            </div>
            <button className="btn btn--wa btn--full" disabled={soldOut} onClick={buyNow}>
              <WhatsAppIcon size={17} />
              <span>Buy now via WhatsApp</span>
            </button>
            <div className="pdp-mini">
              <button className={`text-btn ${wished ? "is-on" : ""}`} onClick={() => toggleWishlist(product.id)}>
                <HeartIcon size={15} filled={wished} /> {wished ? "Saved" : "Save to wishlist"}
              </button>
              <button className="text-btn" onClick={share}>
                <ShareIcon size={15} /> Share
              </button>
            </div>
          </div>

          <div className="pdp-acc load-in" style={{ "--d": "540ms" }}>
            <Accordion title="Details" open>
              <p>{categoryLabel(product.category)} · {product.description} Designed and strung by hand in small batches.</p>
            </Accordion>
            <Accordion title="Care">
              <p>Store separately in a soft pouch. Keep away from perfume, lotion and water, and wipe gently with a dry cloth to keep the shine.</p>
            </Accordion>
            <Accordion title="Want it customised?">
              <p>Different size, colours, initials or a matching set? <Link to="/custom" className="text-link">Request a custom version →</Link></p>
            </Accordion>
            <Accordion title="How ordering works">
              <p>Add pieces to your bag and check out — your order opens in WhatsApp, already written for you. We confirm availability, delivery fee and payment there.</p>
            </Accordion>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section wrap">
          <div className="sec-head" data-reveal>
            <div>
              <p className="eyebrow">You may also like</p>
              <h2 className="h2">Complete the look</h2>
            </div>
          </div>
          <div className="pgrid">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </>
  );
};

export default Product;
