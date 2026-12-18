// src/pages/About.jsx
import React from "react";
import { Link } from "react-router-dom";
import { assets } from "../data/products";

const values = [
  { word: "Minimal", text: "Nothing added that doesn't need to be there." },
  { word: "Elegant", text: "Soft sparkle that sits quietly against the skin." },
  { word: "Eternal", text: "Designed to be worn for years, not seasons." },
];

const About = () => (
  <div className="about">
    <header className="wrap page-pad page-head about-head">
      <p className="eyebrow load-in">Our story</p>
      <h1 className="h1 h1--page">
        <span className="line-mask"><span>The elegance of</span></span>
        <br />
        <span className="line-mask"><em>subtle sparkle</em></span>
      </h1>
    </header>

    <div className="wrap about-banner" data-reveal>
      <div data-parallax="0.08"><img src={assets.let5} alt="Handmade waist beads" /></div>
    </div>

    <section className="wrap about-split">
      <p className="about-lead" data-reveal>
        Kim's Royal Bloom is a minimal, luxury beadwork house dedicated to the
        elegance of subtle sparkle.
      </p>
      <div className="about-body">
        <p data-reveal>
          Each bracelet, anklet, waist bead and necklace is crafted to sit softly
          against the skin, reflecting light like liquid glass.
        </p>
        <p data-reveal>
          We source premium materials and design in small batches, so every piece
          feels intentional, elevated and personal — translucent textures and gold
          accents for a modern yet timeless look.
        </p>
        <p data-reveal>
          Our collections are curated with care — from the first sketch, to
          hand-assembled beads, to the final polish before your piece is shipped.
        </p>
      </div>
    </section>

    <section className="wrap values">
      {values.map((v, i) => (
        <div className="value" key={v.word} data-reveal style={{ "--d": `${i * 100}ms` }}>
          <span>0{i + 1}</span>
          <h3 className="h3">{v.word}</h3>
          <p>{v.text}</p>
        </div>
      ))}
    </section>

    <section className="wrap about-duo">
      <div className="about-duo-img" data-reveal><div data-parallax="0.05"><img src={assets.let2} alt="" /></div></div>
      <div className="about-duo-img about-duo-img--offset" data-reveal style={{ "--d": "120ms" }}>
        <div data-parallax="-0.07"><img src={assets.let7} alt="" /></div>
      </div>
    </section>

    <div className="wrap about-cta" data-reveal>
      <Link to="/shop" className="btn magnetic"><span>Shop the collection</span></Link>
    </div>
  </div>
);

export default About;
