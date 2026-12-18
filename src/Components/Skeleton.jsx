// src/Components/Skeleton.jsx — shimmering placeholders while products load.
import React from "react";

export const SkeletonCard = () => (
  <div className="sk-card" aria-hidden="true">
    <div className="sk sk-media" />
    <div className="sk sk-line sk-line--sm" />
    <div className="sk sk-line" />
    <div className="sk sk-line sk-line--xs" />
  </div>
);

export const SkeletonGrid = ({ count = 4, className = "pgrid" }) => (
  <div className={className} aria-busy="true" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

export const SkeletonProduct = () => (
  <section className="pdp wrap" aria-busy="true" aria-label="Loading product">
    <div className="sk sk-pdp-media" />
    <div className="sk-pdp-info">
      <div className="sk sk-line sk-line--sm" />
      <div className="sk sk-line sk-line--xl" />
      <div className="sk sk-line sk-line--md" />
      <div className="sk sk-line" />
      <div className="sk sk-line" />
      <div className="sk sk-btn" />
    </div>
  </section>
);
