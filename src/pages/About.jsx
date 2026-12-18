// src/pages/About.jsx — "Our story": an editorial page about the brand and how pieces are made.
import React from "react";
import { Link } from "react-router-dom";
import { assets, categories } from "../data/products";
import { useStore } from "../context/contexts";
import { ArrowIcon, SparkIcon, WhatsAppIcon } from "../Components/Icons";
import { whatsappLink } from "../lib/util";

const MANIFESTO =
  "Every bead is chosen, strung and finished by hand — so the piece you wear feels like it was made for you alone.";

const PROCESS = [
  { img: "let1", title: "Choosing the beads", text: "Onyx, tiger eye, pearl and gold accents — picked one by one for colour, weight and shine." },
  { img: "let4", title: "Strung by hand", text: "Each piece is assembled bead by bead, sized to the wrist, waist or ankle it's made for." },
  { img: "let6", title: "Finished & polished", text: "Knots secured, charms set and every bead polished before it leaves our hands." },
  { img: "let8", title: "Straight to you", text: "We confirm every order personally on WhatsApp and arrange delivery or pickup." },
];

const VALUES = [
  { word: "Minimal", text: "Nothing added that doesn't need to be there." },
  { word: "Elegant", text: "Soft sparkle that sits quietly against the skin." },
  { word: "Personal", text: "Small batches and custom pieces, made to be yours." },
];

const About = () => {
  const { products, settings } = useStore();
  const live = products.filter((p) => p.active !== false).length;
  const stats = [
    { n: live || "—", label: "Designs in the shop" },
    { n: categories.length, label: "Collections" },
    { n: "100%", label: "Hand-strung" },
    { n: "1:1", label: "Service on WhatsApp" },
  ];
  const strip = ["let1", "let2", "let3", "let4", "let5", "let6", "let7", "let8"];

  return (
    <div className="os">
      {/* Hero */}
      <section className="wrap page-pad os-hero">
        <div className="os-hero-copy">
          <p className="eyebrow load-in">Our story</p>
          <h1 className="h1 h1--page">
            <span className="line-mask"><span>Strung by hand,</span></span>
            <br />
            <span className="line-mask"><em>worn with heart</em></span>
          </h1>
          <p className="muted os-hero-lead load-in" style={{ "--d": "320ms" }}>
            Kim's Royal Bloom is a small beadwork house making bracelets, waist beads,
            anklets and necklaces with a quiet, luxurious sparkle — each one finished by hand.
          </p>
          <div className="os-hero-cta load-in" style={{ "--d": "440ms" }}>
            <Link to="/shop" className="btn magnetic"><span>Shop the collection</span></Link>
            <Link to="/custom" className="btn btn--ghost"><span>Design your own</span></Link>
          </div>
        </div>
        <div className="os-collage load-in" style={{ "--d": "200ms" }}>
          <div className="os-collage-main" data-parallax="0.05"><img src={assets.let5} alt="Hand-strung bracelets" /></div>
          <div className="os-collage-side" data-parallax="-0.08"><img src={assets.let2} alt="" /></div>
          <div className="os-badge" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="os-badge-ring">
              <defs><path id="os-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
              <text textLength="284" lengthAdjust="spacingAndGlyphs"><textPath href="#os-circle" textLength="284" lengthAdjust="spacingAndGlyphs">HAND-STRUNG · SMALL BATCHES · MADE FOR YOU · </textPath></text>
            </svg>
            <SparkIcon size={22} />
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className="wrap os-manifesto" data-reveal>
        <p>
          {MANIFESTO.split(" ").map((w, i) => (
            <span key={i} style={{ "--w": i }}>{w} </span>
          ))}
        </p>
      </section>

      {/* Numbers */}
      <section className="wrap os-stats">
        {stats.map((s, i) => (
          <div key={s.label} className="os-stat" data-reveal style={{ "--d": `${i * 90}ms` }}>
            <strong>{s.n}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </section>

      {/* Process */}
      <section className="wrap os-process">
        <header className="os-sec-head" data-reveal>
          <p className="eyebrow">The making</p>
          <h2 className="h2">How your piece <em>comes to life</em></h2>
        </header>
        <ol className="os-steps">
          {PROCESS.map((p, i) => (
            <li key={p.title} className="os-step" data-reveal style={{ "--d": `${i * 80}ms` }}>
              <div className="os-step-img"><img src={assets[p.img]} alt="" loading="lazy" /></div>
              <div className="os-step-text">
                <span className="os-step-n">0{i + 1}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Values */}
      <section className="wrap os-values">
        {VALUES.map((v, i) => (
          <div key={v.word} className="os-value" data-reveal style={{ "--d": `${i * 100}ms` }}>
            <span className="os-value-n">0{i + 1}</span>
            <h3>{v.word}</h3>
            <p>{v.text}</p>
          </div>
        ))}
      </section>

      {/* Photo strip */}
      <section className="os-strip" aria-hidden="true">
        <div className="os-strip-track">
          {[...strip, ...strip].map((k, i) => (
            <img key={i} src={assets[k]} alt="" loading="lazy" />
          ))}
        </div>
      </section>

      {/* Closing */}
      <section className="wrap os-end" data-reveal>
        <div className="os-end-card">
          <p className="eyebrow">Made for you</p>
          <h2 className="h2">Find a piece — or <em>dream one up</em></h2>
          <p className="muted">Browse the collection, or tell us your idea and we'll string it by hand.</p>
          <div className="os-end-cta">
            <Link to="/shop" className="btn magnetic"><span>Shop the collection</span><ArrowIcon size={16} /></Link>
            <Link to="/custom" className="btn btn--ghost"><span>Request a custom piece</span></Link>
            <a className="btn btn--wa" href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom!")} target="_blank" rel="noreferrer">
              <WhatsAppIcon size={16} /><span>Chat with us</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
