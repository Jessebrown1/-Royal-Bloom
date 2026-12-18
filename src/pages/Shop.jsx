// src/pages/Shop.jsx — catalog with filters, sort, search and grid density.
import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../context/contexts";
import { categories } from "../data/products";
import { money } from "../lib/util";
import ProductCard from "../Components/ProductCard";
import { SkeletonGrid } from "../Components/Skeleton";
import { CloseIcon, FilterIcon, GridIcon, SearchIcon } from "../Components/Icons";

const sorts = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name A–Z" },
];

const sorters = {
  featured: (a, b) => (b.featured === true) - (a.featured === true) || a.id - b.id,
  newest: (a, b) => b.createdAt - a.createdAt,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

const Shop = () => {
  const { products, productsReady } = useStore();
  const [params, setParams] = useSearchParams();
  const category = params.get("c") || "all";
  const sort = params.get("sort") || "featured";
  const q = params.get("q") || "";

  const priceCap = Math.max(100, Math.ceil(Math.max(0, ...products.map((p) => p.price)) / 50) * 50);
  const [maxPrice, setMaxPrice] = useState(null);
  const [minPrice, setMinPrice] = useState(0);
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [dense, setDense] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hi = maxPrice ?? priceCap;

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all" || (key === "sort" && value === "featured")) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const counts = useMemo(() => {
    const c = { all: products.length };
    categories.forEach((cat) => (c[cat.id] = products.filter((p) => p.category === cat.id).length));
    return c;
  }, [products]);

  const term = q.trim().toLowerCase();
  const filtered = products
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => !term || `${p.name} ${p.description}`.toLowerCase().includes(term))
    .filter((p) => p.price >= minPrice && p.price <= hi)
    .filter((p) => !inStock || p.stock > 0)
    .filter((p) => !onSale || p.compareAt > p.price)
    .sort(sorters[sort] || sorters.featured);

  const activeCat = categories.find((c) => c.id === category);
  const chips = [
    activeCat && { label: activeCat.label, clear: () => setParam("c", "all") },
    term && { label: `“${q}”`, clear: () => setParam("q", "") },
    (minPrice > 0 || hi < priceCap) && {
      label: `${money(minPrice)} – ${money(hi)}`,
      clear: () => {
        setMinPrice(0);
        setMaxPrice(null);
      },
    },
    inStock && { label: "In stock", clear: () => setInStock(false) },
    onSale && { label: "On sale", clear: () => setOnSale(false) },
  ].filter(Boolean);

  const clearAll = () => {
    setParams({}, { replace: true });
    setMinPrice(0);
    setMaxPrice(null);
    setInStock(false);
    setOnSale(false);
  };

  return (
    <div className="shop wrap">
      <header className="shop-head">
        <nav className="crumbs load-in">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>{activeCat ? activeCat.label : "Shop"}</span>
        </nav>
        <h1 className="h1 h1--page">
          <span className="line-mask">
            <span>{activeCat ? activeCat.label : <>The <em>Collection</em></>}</span>
          </span>
        </h1>
      </header>

      <div className="shop-layout">
        {/* FILTERS */}
        <aside className={`filters ${filtersOpen ? "is-open" : ""}`}>
          <div className="filters-scrim" onClick={() => setFiltersOpen(false)} />
          <div className="filters-panel">
            <div className="filters-head">
              <strong>Filters</strong>
              <button className="icon-btn" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <CloseIcon />
              </button>
            </div>

            <label className="filter-search">
              <SearchIcon size={16} />
              <input
                value={q}
                onChange={(e) => setParam("q", e.target.value)}
                placeholder="Search pieces"
                aria-label="Search pieces"
              />
            </label>

            <div className="filter-group">
              <p className="filter-title">Category</p>
              {[{ id: "all", label: "All pieces" }, ...categories].map((c) => (
                <button
                  key={c.id}
                  className={`filter-opt ${category === c.id ? "is-on" : ""}`}
                  onClick={() => setParam("c", c.id)}
                >
                  <span className="filter-radio" />
                  <span>{c.label}</span>
                  <small>{counts[c.id] ?? 0}</small>
                </button>
              ))}
            </div>

            <div className="filter-group">
              <p className="filter-title">Price</p>
              <div className="range">
                <div
                  className="range-fill"
                  style={{ left: `${(minPrice / priceCap) * 100}%`, right: `${100 - (hi / priceCap) * 100}%` }}
                />
                <input
                  type="range"
                  min="0"
                  max={priceCap}
                  step="5"
                  value={minPrice}
                  onChange={(e) => setMinPrice(Math.min(Number(e.target.value), hi - 5))}
                  aria-label="Minimum price"
                />
                <input
                  type="range"
                  min="0"
                  max={priceCap}
                  step="5"
                  value={hi}
                  onChange={(e) => setMaxPrice(Math.max(Number(e.target.value), minPrice + 5))}
                  aria-label="Maximum price"
                />
              </div>
              <div className="range-values">
                <span>{money(minPrice)}</span>
                <span>{money(hi)}</span>
              </div>
            </div>

            <div className="filter-group">
              <p className="filter-title">Availability</p>
              <label className="switch">
                <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
                <span className="switch-ui" />
                In stock only
              </label>
              <label className="switch">
                <input type="checkbox" checked={onSale} onChange={(e) => setOnSale(e.target.checked)} />
                <span className="switch-ui" />
                On sale
              </label>
            </div>

            <button className="btn btn--ghost btn--full btn--sm" onClick={clearAll}>
              <span>Clear all filters</span>
            </button>
            <button className="btn btn--full btn--sm filters-apply" onClick={() => setFiltersOpen(false)}>
              <span>Show {filtered.length} results</span>
            </button>
          </div>
        </aside>

        {/* RESULTS */}
        <section className="results">
          <div className="toolbar">
            <button className="pill-btn toolbar-filter" onClick={() => setFiltersOpen(true)}>
              <FilterIcon size={16} />
              Filters {chips.length > 0 && <b>{chips.length}</b>}
            </button>
            <p className="toolbar-count">
              <strong>{filtered.length}</strong> {filtered.length === 1 ? "piece" : "pieces"}
            </p>
            <div className="toolbar-right">
              <label className="select">
                <span>Sort</span>
                <select value={sort} onChange={(e) => setParam("sort", e.target.value)}>
                  {sorts.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </label>
              <button
                className={`icon-btn icon-btn--ring density ${dense ? "is-on" : ""}`}
                onClick={() => setDense((d) => !d)}
                aria-label={dense ? "Show larger cards" : "Show more per row"}
                title={dense ? "Larger cards" : "More per row"}
              >
                <GridIcon size={16} />
              </button>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="chip-row active-chips">
              {chips.map((c) => (
                <button key={c.label} className="chip chip--on" onClick={c.clear}>
                  {c.label} <CloseIcon size={12} />
                </button>
              ))}
              <button className="text-btn" onClick={clearAll}>Clear all</button>
            </div>
          )}

          {!productsReady && products.length === 0 ? (
            <SkeletonGrid count={6} className={`pgrid pgrid--shop ${dense ? "is-dense" : ""}`} />
          ) : filtered.length === 0 ? (
            <div className="empty-state empty-state--page">
              <p>No pieces match these filters.</p>
              <button className="btn btn--sm" onClick={clearAll}><span>Reset filters</span></button>
            </div>
          ) : (
            <div key={`${category}-${sort}`} className={`pgrid pgrid--shop ${dense ? "is-dense" : ""}`}>
              {filtered.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Shop;
