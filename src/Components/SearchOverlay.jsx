// src/Components/SearchOverlay.jsx — instant product search (⌘K).
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/contexts";
import { categories, categoryLabel } from "../data/products";
import { money } from "../lib/util";
import { ArrowIcon, CloseIcon, SearchIcon } from "./Icons";

const SearchOverlay = ({ open, onClose }) => {
  const { products } = useStore();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("menu-open");
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("menu-open");
    };
  }, [open, onClose]);

  const term = q.trim().toLowerCase();
  const results = term
    ? products
        .filter((p) =>
          [p.name, p.description, categoryLabel(p.category)].join(" ").toLowerCase().includes(term)
        )
        .slice(0, 6)
    : [];

  const close = () => {
    setQ("");
    setCursor(0);
    onClose();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(results.length - 1, c + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === "Enter") {
      if (results[cursor]) navigate(`/product/${results[cursor].id}`);
      else if (term) navigate(`/shop?q=${encodeURIComponent(q.trim())}`);
      close();
    }
  };

  return (
    <div className={`search ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="search-scrim" onClick={close} />
      <div className="search-panel" role="dialog" aria-label="Search">
        <div className="search-bar">
          <SearchIcon size={20} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setCursor(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search bracelets, waist beads, necklaces…"
            tabIndex={open ? 0 : -1}
          />
          <button className="icon-btn" onClick={close} aria-label="Close search" tabIndex={open ? 0 : -1}>
            <CloseIcon />
          </button>
        </div>

        {!term && (
          <div className="search-suggest">
            <p className="eyebrow">Browse</p>
            <div className="chip-row">
              {categories.map((c) => (
                <Link key={c.id} to={`/shop?c=${c.id}`} className="chip" onClick={close} tabIndex={open ? 0 : -1}>
                  {c.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {term && (
          <ul className="search-results">
            {results.length === 0 && <li className="search-empty">No pieces match “{q}”.</li>}
            {results.map((p, i) => (
              <li key={p.id}>
                <Link
                  to={`/product/${p.id}`}
                  className={`search-hit ${i === cursor ? "is-active" : ""}`}
                  onMouseEnter={() => setCursor(i)}
                  onClick={close}
                >
                  <img src={p.image} alt="" />
                  <span className="search-hit-text">
                    <strong>{p.name}</strong>
                    <small>{categoryLabel(p.category)}</small>
                  </span>
                  <span className="search-hit-price">{money(p.price)}</span>
                  <ArrowIcon size={16} />
                </Link>
              </li>
            ))}
            {results.length > 0 && (
              <li>
                <Link to={`/shop?q=${encodeURIComponent(q.trim())}`} className="search-all" onClick={close}>
                  See all results for “{q.trim()}”
                </Link>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
};

export default SearchOverlay;
