// src/components/Navbar.jsx
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useAuth, useStore } from "../context/contexts";
import { categories } from "../data/products";
import { ArrowIcon, CartIcon, CloseIcon, GridIcon, HeartIcon, SearchIcon, StoreIcon, UserIcon, WhatsAppIcon } from "./Icons";
import { whatsappLink } from "../lib/util";
import { assets } from "../data/products";
import ThemeToggle from "./ThemeToggle";
import SearchOverlay from "./SearchOverlay";

const Navbar = () => {
  const { count, toggleCart } = useCart();
  const { wishlist, settings, products } = useStore();
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [nav, setNav] = useState({ scrolled: false, hidden: false });
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > lastY.current;
      lastY.current = y;
      setNav((s) => {
        const next = { scrolled: y > 40, hidden: down && y > 400 };
        return next.scrolled === s.scrolled && next.hidden === s.hidden ? s : next;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ⌘K / Ctrl+K opens search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menu);
  }, [menu]);

  const activeCat = new URLSearchParams(search).get("c");
  const catActive = (id) => pathname === "/shop" && activeCat === id;

  return (
    <>
      {settings.announcement && (
        <div className="announce">
          <div className="announce-track">
            {[0, 1, 2, 3].map((i) => (
              <span key={i}>{settings.announcement}</span>
            ))}
          </div>
        </div>
      )}

      <header className={`nav ${nav.scrolled ? "is-scrolled" : ""} ${nav.hidden && !menu ? "is-hidden" : ""}`}>
        <div className="nav-inner">
          <button
            className={`nav-burger ${menu ? "is-open" : ""}`}
            onClick={() => setMenu(true)}
            aria-label="Open menu"
            aria-expanded={menu}
          >
            <span className="burger-lines" aria-hidden="true"><i /><i /><i /></span>
          </button>

          <Link to="/" className="logo" aria-label="Kim's Royal Bloom home">
            <small>Kim's</small>
            <span>Royal Bloom</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/shop" end className={() => (pathname === "/shop" && !activeCat ? "active" : "")}>
              Shop All
            </NavLink>
            {categories.map((c) => (
              <Link key={c.id} to={`/shop?c=${c.id}`} className={catActive(c.id) ? "active" : ""}>
                {c.label}
              </Link>
            ))}
            <NavLink to="/custom">Custom</NavLink>
            <NavLink to="/about">Our Story</NavLink>
          </nav>

          <div className="nav-icons">
            <button className="icon-btn nav-search nav-desk" onClick={() => setSearchOpen(true)} aria-label="Search">
              <SearchIcon />
              <kbd>⌘K</kbd>
            </button>
            <ThemeToggle className="icon-btn nav-desk" />
            <Link
              to={user ? "/account" : "/account/login"}
              className={`icon-btn nav-account nav-desk ${user ? "is-on" : ""}`}
              aria-label={user ? "My account" : "Log in"}
              title={user ? "My account" : "Log in / Create account"}
            >
              <UserIcon />
              {user && <span className="nav-account-dot" />}
            </Link>
            <Link to="/wishlist" className="icon-btn with-count nav-desk" aria-label="Wishlist">
              <HeartIcon />
              {wishlist.length > 0 && <span className="count">{wishlist.length}</span>}
            </Link>
            <button className="icon-btn with-count nav-cart" onClick={toggleCart} aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}>
              <CartIcon size={21} />
              {count > 0 && (
                <span key={count} className="count count--pop">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile: floating liquid-glass dock */}
      <nav className={`dock ${nav.hidden && !menu ? "is-tucked" : ""}`} aria-label="Quick navigation">
        <NavLink to="/" end className="dock-item"><StoreIcon size={20} /><span>Home</span></NavLink>
        <NavLink to="/shop" className="dock-item"><GridIcon size={19} /><span>Shop</span></NavLink>
        <button className="dock-item dock-item--search" onClick={() => setSearchOpen(true)} aria-label="Search">
          <span className="dock-search"><SearchIcon size={20} /></span>
        </button>
        <NavLink to="/wishlist" className="dock-item">
          <HeartIcon size={20} /><span>Saved</span>
          {wishlist.length > 0 && <b className="dock-badge">{wishlist.length}</b>}
        </NavLink>
        <NavLink to={user ? "/account" : "/account/login"} className="dock-item">
          <UserIcon size={20} /><span>{user ? "Account" : "Log in"}</span>
        </NavLink>
      </nav>

      {/* Mobile: full-screen liquid-glass menu */}
      <div className={`lg-menu ${menu ? "is-open" : ""}`} aria-hidden={!menu}>
        <div className="lg-menu-bg" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="lg-menu-glass">
          <div className="lg-menu-head">
            <span className="logo logo--sm"><small>Kim's</small><span>Royal Bloom</span></span>
            <button className="lg-close" onClick={() => setMenu(false)} aria-label="Close menu" tabIndex={menu ? 0 : -1}>
              <CloseIcon />
            </button>
          </div>

          <div className="lg-cats">
            {categories.map((c, i) => (
              <Link
                key={c.id}
                to={`/shop?c=${c.id}`}
                className="lg-cat"
                style={{ "--i": i }}
                onClick={() => setMenu(false)}
                tabIndex={menu ? 0 : -1}
              >
                <img src={products.find((p) => p.category === c.id)?.image || assets.let1} alt="" />
                <span>{c.label}</span>
              </Link>
            ))}
          </div>

          <nav className="lg-links">
            {[
              { to: "/shop", label: "Shop all" },
              { to: "/custom", label: "Custom order" },
              { to: "/wishlist", label: "Wishlist" },
              { to: user ? "/account" : "/account/login", label: user ? "My account" : "Log in / Sign up" },
              { to: "/about", label: "Our story" },
              { to: "/contact", label: "Contact" },
            ].map((l, i) => (
              <Link key={l.to} to={l.to} style={{ "--i": i + 4 }} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
                <span>{l.label}</span>
                <ArrowIcon size={18} />
              </Link>
            ))}
          </nav>

          <div className="lg-foot">
            <ThemeToggle className="lg-pill" withLabel />
            <a
              className="lg-pill lg-pill--wa"
              href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom!")}
              target="_blank"
              rel="noreferrer"
              tabIndex={menu ? 0 : -1}
            >
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
          </div>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
