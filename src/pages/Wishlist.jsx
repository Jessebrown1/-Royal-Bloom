// src/pages/Wishlist.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/contexts";
import { useCart } from "../context/contexts";
import ProductCard from "../Components/ProductCard";
import { SkeletonGrid } from "../Components/Skeleton";
import { HeartIcon } from "../Components/Icons";

const Wishlist = () => {
  const { wishlist, getProduct, productsReady } = useStore();
  const { addToCart } = useCart();
  const items = wishlist.map(getProduct).filter((p) => p && p.active !== false);
  const available = items.filter((p) => p.stock > 0);

  return (
    <div className="wrap page-pad">
      <header className="page-head">
        <p className="eyebrow load-in">{items.length} saved</p>
        <h1 className="h1 h1--page">
          <span className="line-mask"><span>Your <em>Wishlist</em></span></span>
        </h1>
        {available.length > 0 && (
          <button
            className="btn btn--sm load-in"
            style={{ "--d": "300ms" }}
            onClick={() => available.forEach((p, i) => addToCart(p, 1, { open: i === available.length - 1 }))}
          >
            <span>Add all to bag</span>
          </button>
        )}
      </header>

      {!productsReady && wishlist.length > 0 && items.length === 0 ? (
        <SkeletonGrid count={Math.min(4, wishlist.length)} />
      ) : items.length === 0 ? (
        <div className="empty-state empty-state--page">
          <span className="empty-icon"><HeartIcon size={26} /></span>
          <p>Nothing saved yet. Tap the heart on any piece to keep it here.</p>
          <Link to="/shop" className="btn btn--sm"><span>Browse the collection</span></Link>
        </div>
      ) : (
        <div className="pgrid">
          {items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
