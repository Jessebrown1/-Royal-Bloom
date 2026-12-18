// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/contexts";
import { categories } from "../data/products";
import { whatsappLink } from "../lib/util";
import { WhatsAppIcon } from "./Icons";
import ThemeToggle from "./ThemeToggle";

const Footer = () => {
  const { settings } = useStore();

  return (
    <footer className="footer">
      <div className="footer-top wrap">
        <div className="footer-brand">
          <Link to="/" className="logo logo--lg">
            <small>Kim's</small>
            <span>Royal Bloom</span>
          </Link>
          <p>
            Handmade waist beads, bracelets, anklets and necklaces — designed in
            small batches and made to sit softly against the skin.
          </p>
          <a
            className="btn btn--wa btn--sm"
            href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom! I have a question.")}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsAppIcon size={16} />
            <span>Chat on WhatsApp</span>
          </a>
        </div>

        <div className="footer-col">
          <p className="eyebrow">Shop</p>
          <Link to="/shop">Shop All</Link>
          {categories.map((c) => (
            <Link key={c.id} to={`/shop?c=${c.id}`}>{c.label}</Link>
          ))}
        </div>

        <div className="footer-col">
          <p className="eyebrow">Help</p>
          <Link to="/custom">Custom orders</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/cart">Your Bag</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/about">Our Story</Link>
        </div>

        <div className="footer-col">
          <p className="eyebrow">Follow</p>
          <span>Instagram</span>
          <span>TikTok</span>
          <span>WhatsApp</span>
        </div>
      </div>

      <div className="footer-word wrap" aria-hidden="true">
        Royal <em>Bloom</em>
      </div>

      <div className="footer-bottom wrap">
        <span>© {new Date().getFullYear()} Kim's Royal Bloom. All rights reserved.</span>
        <div className="footer-bottom-right">
          <ThemeToggle className="pill-btn pill-btn--ghost" withLabel />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
