// src/components/Navbar.jsx
import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/contexts";
import { useAuth, useStore } from "../context/contexts";
import { ArrowIcon, CartIcon, CloseIcon, GridIcon, HeartIcon, MailIcon, SearchIcon, SparkIcon, StoreIcon, UserIcon, WhatsAppIcon } from "./Icons";
import { assets } from "../data/products";
import { whatsappLink } from "../lib/util";
import ThemeToggle from "./ThemeToggle";
import SearchOverlay from "./SearchOverlay";

const Navbar = () => {
  const { count, toggleCart } = useCart();
  const { wishlist, settings } = useStore();
  const { user, profile } = useAuth();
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
    if (!menu) return;
    const onKey = (e) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const close = () => setMenu(false);
  const tab = menu ? 0 : -1;
  const firstName = (profile?.name || user?.displayName || user?.email || "").split(/[ @]/)[0];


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
            <NavLink to="/shop">
              Shop All
            </NavLink>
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

      {/* Mobile: liquid-glass side sheet */}
      <div className={`mm ${menu ? "is-open" : ""}`} aria-hidden={!menu}>
        <button className="mm-backdrop" onClick={close} aria-label="Close menu" tabIndex={-1} />
        <aside className="mm-sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mm-head mm-in" style={{ "--i": 0 }}>
            <span className="logo logo--sm"><small>Kim's</small><span>Royal Bloom</span></span>
            <button className="mm-close" onClick={close} aria-label="Close menu" tabIndex={tab}>
              <CloseIcon />
            </button>
          </div>

          <button className="mm-search mm-in" style={{ "--i": 1 }} onClick={() => { close(); setSearchOpen(true); }} tabIndex={tab}>
            <SearchIcon size={18} />
            <span>Search beads, bracelets…</span>
          </button>

          <Link to={user ? "/account" : "/account/login"} className="mm-account mm-in" style={{ "--i": 2 }} onClick={close} tabIndex={tab}>
            <span className="mm-avatar">{user ? firstName.charAt(0).toUpperCase() : <UserIcon size={18} />}</span>
            <span className="mm-account-text">
              <strong>{user ? `Hello, ${firstName}` : "Welcome"}</strong>
              <small>{user ? "Your orders & custom requests" : "Log in or create an account"}</small>
            </span>
            <ArrowIcon size={16} />
          </Link>

          <Link to="/custom" className="mm-feature mm-in" style={{ "--i": 3 }} onClick={close} tabIndex={tab}>
            <img src={assets.let5} alt="" />
            <span className="mm-feature-text">
              <small>Made for you</small>
              <strong>Design your own piece</strong>
            </span>
            <span className="mm-feature-go"><ArrowIcon size={16} /></span>
          </Link>

          <nav className="mm-grid">
            {[
              { to: "/", label: "Home", icon: StoreIcon },
              { to: "/shop", label: "Shop all", icon: GridIcon },
              { to: "/wishlist", label: "Saved", icon: HeartIcon, count: wishlist.length },
              { label: "Bag", icon: CartIcon, count, onClick: () => { close(); toggleCart(); } },
              { to: "/about", label: "Our story", icon: SparkIcon },
              { to: "/contact", label: "Contact", icon: MailIcon },
            ].map((l, i) => {
              const inner = (
                <>
                  <span className="mm-tile-icon"><l.icon size={19} />{l.count > 0 && <b>{l.count}</b>}</span>
                  <span>{l.label}</span>
                </>
              );
              return l.to ? (
                <NavLink key={l.label} to={l.to} end={l.to === "/"} className="mm-tile mm-in" style={{ "--i": i + 4 }} onClick={close} tabIndex={tab}>
                  {inner}
                </NavLink>
              ) : (
                <button key={l.label} className="mm-tile mm-in" style={{ "--i": i + 4 }} onClick={l.onClick} tabIndex={tab}>
                  {inner}
                </button>
              );
            })}
          </nav>

          <div className="mm-foot mm-in" style={{ "--i": 10 }}>
            <ThemeToggle className="mm-pill" withLabel />
            <a
              className="mm-pill mm-pill--wa"
              href={whatsappLink(settings.whatsapp, "Hello Kim's Royal Bloom!")}
              target="_blank"
              rel="noreferrer"
              tabIndex={tab}
            >
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
          </div>
        </aside>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};

export default Navbar;
