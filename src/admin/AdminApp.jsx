// src/admin/AdminApp.jsx — email/password gate, layout and routes for /admin.
// Access is decided by the account's role (set in the database), not the browser.
import React, { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth, useStore } from "../context/contexts";
import { backend, isDemo } from "../lib/backend";
import ThemeToggle from "../Components/ThemeToggle";
import GoogleButton, { OrDivider } from "../Components/GoogleButton";
import { assets } from "../data/products";
import {
  BoxIcon, ChartIcon, PaletteIcon, SparkIcon, LockIcon, LogoutIcon, MailIcon, MenuIcon, ReceiptIcon, SettingsIcon, ShieldIcon, StoreIcon,
} from "../Components/Icons";
import Overview from "./Overview";
import Products from "./Products";
import Orders from "./Orders";
import Settings from "./Settings";
import Requests from "./Requests";
import AdminLoading from "./AdminLoading";
import Appearance from "./Appearance";
import { NotifyBell, NotifyPops } from "./Notifications";
import { usePrefs } from "./prefs";
import { useNotifications } from "./useNotifications";

const Gate = ({ children }) => (
  <div className="ad-login">
    <div className="ad-bg" aria-hidden="true"><i /><i /><i /></div>
    {children}
  </div>
);

const AdminLogin = () => {
  const { signIn, resetPassword } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [reset, setReset] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    backend.takeAuthError().then((m) => m && setErr(m));
  }, []);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      if (reset) {
        await resetPassword(form.email.trim());
        setMsg("If that email has an account, a reset link is on its way.");
        setReset(false);
      } else {
        await signIn({ email: form.email.trim(), password: form.password });
      }
    } catch (error) {
      setErr(error.message);
      setShake(true);
    }
    setBusy(false);
  };

  return (
    <Gate>
      <div className="ad-login-split">
      <div className="ad-login-visual">
        <img src={assets.let4} alt="" />
        <div className="ad-login-visual-copy">
          <span className="ad-login-chip"><ShieldIcon size={14} /> Secure admin area</span>
          <h2>Manage your store with care.</h2>
          <p>Products, orders and settings for Kim's Royal Bloom, all in one place.</p>
        </div>
      </div>
      <form className={`ad-login-card ${shake ? "is-shake" : ""}`} onSubmit={submit} onAnimationEnd={() => setShake(false)}>
        <span className="ad-login-badge"><ShieldIcon size={22} /></span>
        <span className="logo logo--lg"><small>Kim's</small><span>Royal Bloom</span></span>
        <p className="ad-muted">{reset ? "We'll email you a link to reset your password." : "Sign in to the admin dashboard"}</p>
        {!reset && (
          <>
            <GoogleButton next="/admin" className="google-btn--ad" onError={(m) => { setErr(m); setShake(true); }} />
            <OrDivider label="or use email" />
          </>
        )}
        <label className="ad-login-field">
          <MailIcon size={17} />
          <input type="email" required autoComplete="email" placeholder="Email address" value={form.email} onChange={set("email")} autoFocus />
        </label>
        {!reset && (
          <label className="ad-login-field">
            <LockIcon size={17} />
            <input type="password" required autoComplete="current-password" placeholder="Password" value={form.password} onChange={set("password")} />
          </label>
        )}
        {err && <p className="ad-error" role="alert">{err}</p>}
        {msg && <p className="ad-ok">{msg}</p>}
        <button className="btn btn--full" disabled={busy}>
          <span>{busy ? "Please wait…" : reset ? "Send reset link" : "Sign in"}</span>
        </button>
        <button type="button" className="ad-link" onClick={() => { setReset(!reset); setErr(""); }}>
          {reset ? "Back to sign in" : "Forgot password?"}
        </button>
        {isDemo && (
          <p className="ad-demo">
            Demo mode: create an account on the store using an email listed in <code>demoAdminEmails</code> in
            config.js. Real admin security starts once Firebase is connected.
          </p>
        )}
        <Link to="/" className="ad-link">← Back to store</Link>
      </form>
      </div>
    </Gate>
  );
};

const NoAccess = ({ email, onSignOut }) => (
  <Gate>
    <div className="ad-login-card">
      <span className="ad-login-badge ad-login-badge--warn"><LockIcon size={22} /></span>
      <h2 className="ad-login-title">No admin access</h2>
      <p className="ad-muted">
        You're signed in as <strong>{email}</strong>, but this account isn't an admin.
      </p>
      <button className="btn btn--full" onClick={onSignOut}><span>Sign in with another account</span></button>
      <Link to="/" className="ad-link">← Back to store</Link>
    </div>
  </Gate>
);

const nav = [
  { to: "/admin", label: "Overview", icon: ChartIcon, end: true },
  { to: "/admin/products", label: "Products", icon: BoxIcon },
  { to: "/admin/orders", label: "Orders", icon: ReceiptIcon },
  { to: "/admin/requests", label: "Requests", icon: SparkIcon },
  { to: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

const AdminApp = () => {
  const { user, profile, ready, isAdmin, signOut, profileBlocked } = useAuth();
  if (!ready) return <AdminLoading blocked={profileBlocked} />;
  if (!user) return <AdminLogin />;
  if (!isAdmin) return <NoAccess email={profile?.email || user.email} onSignOut={signOut} />;
  return <AdminShell profile={profile} signOut={signOut} />;
};

const AdminShell = ({ profile, signOut }) => {
  const [sideOpen, setSideOpen] = useState(false);
  const [apOpen, setApOpen] = useState(false);
  const { orders, requests, isLive } = useStore();
  const newRequests = requests.filter((r) => r.status === "new").length;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const pending = orders.filter((o) => o.status === "pending").length;
  const { prefs, update, reset } = usePrefs(profile);
  const n = useNotifications(prefs, (x) => navigate(x.to));
  const openNote = (x) => {
    n.markRead(x.id);
    navigate(x.to);
  };

  const logout = () => signOut();
  const firstName = (profile?.name || "Admin").split(" ")[0];
  const title = nav.find((x) => (x.end ? pathname === x.to : pathname.startsWith(x.to)))?.label || "Admin";

  return (
    <div
      className={`ad ${sideOpen ? "side-open" : ""}`}
      data-accent=""
      data-density={prefs.density}
      data-radius={prefs.radius}
      data-font={prefs.font}
      data-glow={prefs.glow ? "on" : "off"}
      data-motion={prefs.motion ? "on" : "off"}
      style={{ "--pick": prefs.accent }}
    >
      <div className="ad-bg" aria-hidden="true"><i /><i /><i /></div>
      <aside className="ad-side">
        <Link to="/admin" className="logo ad-logo" onClick={() => setSideOpen(false)}>
          <small>Kim's</small><span>Royal Bloom</span>
        </Link>
        <p className="ad-side-label">Menu</p>
        <nav className="ad-nav">
          {nav.map((x) => (
            <NavLink key={x.to} to={x.to} end={x.end} onClick={() => setSideOpen(false)}>
              <x.icon size={17} />
              <span>{x.label}</span>
              {x.label === "Orders" && pending > 0 && <b className="ad-pill">{pending}</b>}
              {x.label === "Requests" && newRequests > 0 && <b className="ad-pill">{newRequests}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="ad-side-foot">
          <p className="ad-side-label">Store</p>
          <button className="ad-nav-btn" onClick={() => { setApOpen(true); setSideOpen(false); }}><PaletteIcon size={17} /><span>Appearance</span></button>
          <Link to="/" className="ad-nav-btn"><StoreIcon size={17} /><span>View store</span></Link>
          <button className="ad-nav-btn" onClick={logout}><LogoutIcon size={17} /><span>Log out</span></button>
        </div>
      </aside>
      <div className="ad-scrim" onClick={() => setSideOpen(false)} />

      <div className="ad-main">
        <header className="ad-top">
          <button className="icon-btn ad-burger" onClick={() => setSideOpen(true)} aria-label="Open navigation">
            <MenuIcon />
          </button>
          <div className="ad-top-title">
            <small>Dashboard / {title}</small>
            <h1>{title}</h1>
          </div>
          <div className="ad-top-right">
            <span className={`ad-live ${isLive ? "is-on" : ""}`} title={isLive ? "Updates arrive instantly" : "Connecting…"}>
              <i />{isLive ? "Live" : "Connecting"}
            </span>
            <button className="icon-btn" onClick={() => setApOpen(true)} aria-label="Customize appearance" title="Appearance">
              <PaletteIcon />
            </button>
            <ThemeToggle />
            <NotifyBell n={n} prefs={prefs} update={update} onOpen={openNote} />
            <div className="ad-user">
              <span className="ad-avatar">{firstName.charAt(0).toUpperCase()}</span>
              <span className="ad-user-text"><strong>{firstName}</strong><small>{profile?.email}</small></span>
            </div>
          </div>
        </header>
        <div className="ad-content" key={pathname}>
          <Routes>
            <Route index element={<Overview />} />
            <Route path="products" element={<Products />} />
            <Route path="orders" element={<Orders />} />
            <Route path="requests" element={<Requests />} />
            <Route path="settings" element={<Settings onAppearance={() => setApOpen(true)} />} />
            <Route path="*" element={<Overview />} />
          </Routes>
        </div>
      </div>

      <NotifyPops n={n} onOpen={openNote} />
      <Appearance open={apOpen} onClose={() => setApOpen(false)} prefs={prefs} update={update} reset={reset} />
    </div>
  );
};

export default AdminApp;
