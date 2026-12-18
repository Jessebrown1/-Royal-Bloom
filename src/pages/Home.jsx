// src/pages/Home.jsx
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/contexts";
import { categories, categoryLabel, assets } from "../data/products";
import { money, reducedMotion, whatsappLink } from "../lib/util";
import ProductCard from "../Components/ProductCard";
import { SkeletonGrid } from "../Components/Skeleton";
import { ArrowIcon, WhatsAppIcon } from "../Components/Icons";

/* ---------- Hero: editorial split with photo mosaic + liquid-glass featured card ---------- */
const heroShots = [
  { src: assets.let4, alt: "Handmade beaded bracelets worn on the hand" },
  { src: assets.let3, alt: "Beaded bracelets in a Royal Bloom gift box" },
  { src: assets.let6, alt: "Tiger-eye and black bead bracelets" },
];

const Hero = ({ featured, settings }) => {
  const [i, setI] = useState(0);
  const n = featured.length;

  useEffect(() => {
    if (n < 2 || reducedMotion()) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 4200);
    return () => clearInterval(t);
  }, [n]);

  return (
    <section className="hz wrap">
      <div className="hz-copy">
        <p className="hz-eyebrow load-in" style={{ "--d": "100ms" }}>
          <span className="hz-dot" /> Handmade fine beadwork · Ghana
        </p>
        <h1 className="hz-title">
          <span className="line-mask"><span>Beads that carry</span></span>
          <br />
          <span className="line-mask"><em>a quiet glow</em></span>
        </h1>
        <p className="hz-lede load-in" style={{ "--d": "400ms" }}>
          Waist beads, bracelets, anklets and necklaces — strung by hand in small
          batches and made to be worn every day.
        </p>
        <div className="hz-ctas load-in" style={{ "--d": "520ms" }}>
          <Link to="/shop" className="btn magnetic"><span>Shop the collection</span></Link>
          <a
            className="btn btn--ghost magnetic"
            href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom! I'd like to ask about a custom piece.")}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon size={16} />
            <span>Custom order</span>
          </a>
        </div>
        <ul className="hz-points load-in" style={{ "--d": "650ms" }}>
          <li><b>✦</b> Strung by hand</li>
          <li><b>✦</b> Order on WhatsApp</li>
          <li><b>✦</b> Custom sizes</li>
        </ul>
      </div>

      <div className="hz-mosaic">
        {heroShots.map((s, k) => (
          <figure key={s.src} className={`hz-shot hz-shot--${k}`} style={{ "--k": k }}>
            <img
              src={s.src}
              alt={s.alt}
              width="900"
              height="1100"
              decoding="async"
              {...(k === 0 ? { fetchpriority: "high" } : { loading: "lazy" })}
            />
          </figure>
        ))}

        {n > 0 && (
          <div className="hz-glass load-in" style={{ "--d": "900ms" }}>
            <div className="hz-glass-head">
              <span>Featured</span>
              <span className="hz-glass-dots">
                {featured.map((p, k) => (
                  <button key={p.id} className={k === i ? "is-on" : ""} onClick={() => setI(k)} aria-label={`Show ${p.name}`} />
                ))}
              </span>
            </div>
            <div className="hz-glass-stage">
              {featured.map((p, k) => (
                <Link key={p.id} to={`/product/${p.id}`} className={`hz-slide ${k === i ? "is-on" : ""}`} tabIndex={k === i ? 0 : -1}>
                  <img src={p.image} alt="" loading="lazy" decoding="async" />
                  <span className="hz-slide-text">
                    <small>{categoryLabel(p.category)}</small>
                    <strong>{p.name}</strong>
                    <em>{money(p.price)}</em>
                  </span>
                  <span className="hz-slide-go"><ArrowIcon size={15} /></span>
                </Link>
              ))}
            </div>
          </div>
        )}
        <span className="hz-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <defs><path id="hzring" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
            <text><textPath href="#hzring">Minimal · Elegant · Eternal · Feel Royal · </textPath></text>
          </svg>
        </span>
      </div>
    </section>
  );
};

/* ---------- Tabbed product edit ---------- */
const tabsDef = [
  { id: "new", label: "New arrivals" },
  { id: "featured", label: "Featured" },
  { id: "under", label: "Under ₵150" },
];

const TheEdit = ({ products, loading }) => {
  const [tab, setTab] = useState("new");
  const wrapRef = useRef(null);
  const pillRef = useRef(null);

  useLayoutEffect(() => {
    const place = () => {
      const btn = wrapRef.current?.querySelector(`[data-tab="${tab}"]`);
      if (!btn || !pillRef.current) return;
      pillRef.current.style.width = `${btn.offsetWidth}px`;
      pillRef.current.style.transform = `translateX(${btn.offsetLeft}px)`;
    };
    place();
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener("resize", place);
  }, [tab]);

  const list = (
    tab === "new"
      ? [...products].sort((a, b) => b.createdAt - a.createdAt)
      : tab === "featured"
      ? products.filter((p) => p.featured)
      : products.filter((p) => p.price < 150)
  ).slice(0, 8);

  return (
    <section className="section wrap">
      <div className="sec-head sec-head--center" data-reveal>
        <div>
          <p className="eyebrow">The edit</p>
          <h2 className="h2">Pieces you'll <em>love</em></h2>
        </div>
        <div className="seg" ref={wrapRef} role="tablist">
          <span className="seg-pill" ref={pillRef} aria-hidden="true" />
          {tabsDef.map((t) => (
            <button key={t.id} data-tab={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <SkeletonGrid count={4} />
      ) : list.length === 0 ? (
        <p className="empty-state">Nothing here yet — check back soon.</p>
      ) : (
        <div key={tab} className="pgrid pgrid--swap">
          {list.map((p, k) => <ProductCard key={p.id} product={p} index={k} />)}
        </div>
      )}
      <div className="center-row">
        <Link to="/shop" className="btn btn--ghost"><span>View the full collection</span></Link>
      </div>
    </section>
  );
};

/* ---------- Page ---------- */
const Home = () => {
  const { products, productsReady, settings } = useStore();
  const featured = (products.filter((p) => p.featured).length ? products.filter((p) => p.featured) : products).slice(0, 4);

  const cats = categories.map((c) => {
    const inCat = products.filter((p) => p.category === c.id);
    return { ...c, count: inCat.length, image: inCat[0]?.image || assets.let1 };
  });

  const mosaic = products.slice(0, 5);

  return (
    <>
      <Hero featured={featured} settings={settings} />

      {/* CATEGORY RAIL */}
      <section className="section wrap">
        <div className="sec-head" data-reveal>
          <div>
            <p className="eyebrow">Collections</p>
            <h2 className="h2">Shop by <em>category</em></h2>
          </div>
          <Link to="/shop" className="text-link">All pieces <ArrowIcon size={15} /></Link>
        </div>
        <div className="rail">
          {cats.map((c, k) => (
            <Link key={c.id} to={`/shop?c=${c.id}`} className="rail-card" data-reveal style={{ "--d": `${k * 80}ms` }}>
              <img src={c.image} alt="" loading="lazy" />
              <span className="rail-label">
                <strong>{c.label}</strong>
                <small>{c.count} {c.count === 1 ? "piece" : "pieces"}</small>
              </span>
              <span className="rail-go"><ArrowIcon size={15} /></span>
            </Link>
          ))}
        </div>
      </section>

      <TheEdit products={products} loading={!productsReady && products.length === 0} />

      {/* MOSAIC */}
      {mosaic.length >= 4 && (
        <section className="section wrap">
          <div className="mosaic">
            <div className="mosaic-text" data-reveal>
              <p className="eyebrow">The craft</p>
              <h2 className="h2">Made slowly, <em>by hand</em></h2>
              <p>
                Every piece is sketched, strung bead by bead and polished before it's
                wrapped for you — in small batches, never mass-produced.
              </p>
              <Link to="/about" className="text-link">Our story <ArrowIcon size={15} /></Link>
            </div>
            {mosaic.map((p, k) => (
              <Link key={p.id} to={`/product/${p.id}`} className={`mosaic-tile mosaic-tile--${k}`} data-reveal style={{ "--d": `${k * 90}ms` }}>
                <div data-parallax={k % 2 ? "0.05" : "-0.04"}><img src={p.image} alt={p.name} loading="lazy" /></div>
                <span className="mosaic-cap">{p.name} · {money(p.price)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CUSTOM ORDER BAND */}
      <section className="section wrap">
        <div className="band" data-reveal>
          <div className="band-orbs" aria-hidden="true"><i /><i /><i /></div>
          <div className="band-glass">
            <p className="eyebrow">Made for you</p>
            <h2 className="h2">Want something <em>one of a kind?</em></h2>
            <p>Tell us your colours, size and style — we'll design a piece just for you and confirm everything on WhatsApp.</p>
            <a
              className="btn btn--wa magnetic"
              href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom! I'd like a custom piece.")}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon size={17} />
              <span>Start a custom order</span>
            </a>
          </div>
        </div>
      </section>

      {/* PERKS */}
      <section className="perks wrap" data-reveal>
        {[
          ["Handmade", "Every piece is strung by hand."],
          ["Small batches", "Limited quantities, made with care."],
          ["Order on WhatsApp", "Chat with us to confirm your order."],
          ["Custom pieces", "Ask about sizing and custom colours."],
        ].map(([t, d]) => (
          <div key={t} className="perk">
            <strong>{t}</strong>
            <span>{d}</span>
          </div>
        ))}
      </section>
    </>
  );
};

export default Home;
