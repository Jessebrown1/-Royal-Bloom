// src/components/ProductCard.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useStore, useToast } from "../context/contexts";
import { categoryLabel } from "../data/products";
import { money } from "../lib/util";
import { EyeIcon, HeartIcon, PlusIcon } from "./Icons";
import QuickView from "./QuickView";

export const PriceTag = ({ price, compareAt }) => (
  <span className="price">
    <span>{money(price)}</span>
    {compareAt > price && <s>{money(compareAt)}</s>}
  </span>
);

export const ProductBadges = ({ product }) => {
  const soldOut = product.stock <= 0;
  const sale = product.compareAt > product.price;
  return (
    <div className="badges">
      {soldOut && <span className="badge badge--dark">Sold out</span>}
      {!soldOut && sale && (
        <span className="badge badge--accent">
          −{Math.round((1 - product.price / product.compareAt) * 100)}%
        </span>
      )}
      {!soldOut && product.badge && <span className="badge">{product.badge}</span>}
      {!soldOut && product.stock > 0 && product.stock <= 3 && (
        <span className="badge badge--soft">Only {product.stock} left</span>
      )}
    </div>
  );
};

const ProductCard = ({ product, index = 0 }) => {
  const { addToCart } = useCart();
  const { isWished, toggleWishlist } = useStore();
  const toast = useToast();
  const [quick, setQuick] = useState(false);
  const wished = isWished(product.id);
  const soldOut = product.stock <= 0;

  const onWish = () => {
    toggleWishlist(product.id);
    toast({
      title: wished ? "Removed from wishlist" : "Saved to wishlist",
      text: product.name,
      image: product.image,
      link: wished ? null : { to: "/wishlist", label: "View" },
    });
  };

  return (
    <article className="pcard" data-reveal style={{ "--d": `${(index % 4) * 80}ms` }}>
      <div className="pcard-media">
        <Link to={`/product/${product.id}`} aria-label={product.name}>
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
        <ProductBadges product={product} />
        <button
          className={`pcard-wish ${wished ? "is-on" : ""}`}
          onClick={onWish}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
        >
          <HeartIcon size={16} filled={wished} />
        </button>
        <div className="pcard-actions">
          <button className="pcard-action" onClick={() => setQuick(true)}>
            <EyeIcon size={15} />
            <span>Quick view</span>
          </button>
          <button
            className="pcard-action pcard-action--solid"
            onClick={() => addToCart(product)}
            disabled={soldOut}
          >
            <PlusIcon size={15} />
            <span>{soldOut ? "Sold out" : "Add to bag"}</span>
          </button>
        </div>
      </div>
      <div className="pcard-body">
        <p className="pcard-cat">{categoryLabel(product.category)}</p>
        <Link to={`/product/${product.id}`} className="pcard-name">
          {product.name}
        </Link>
        <PriceTag price={product.price} compareAt={product.compareAt} />
      </div>
      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </article>
  );
};

export default ProductCard;
