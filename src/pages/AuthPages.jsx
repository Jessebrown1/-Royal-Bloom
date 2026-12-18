// src/pages/AuthPages.jsx — log in, create account, forgot / reset password.
import React, { useEffect, useState } from "react";
import { backend } from "../lib/backend";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, useToast } from "../context/contexts";
import { isDemo } from "../lib/backend";
import { LockIcon, MailIcon, UserIcon } from "../Components/Icons";
import GoogleButton, { OrDivider } from "../Components/GoogleButton";
import { assets } from "../data/products";

export const AuthShell = ({ eyebrow, title, sub, children, foot, image = assets.let5, tab }) => (
  <div className="authx">
    <div className="authx-bg" aria-hidden="true">
      <img src={image} alt="" />
    </div>
    <div className="authx-orbs" aria-hidden="true"><i /><i /><i /><i /><i /></div>

    <div className="authx-wrap">
      <aside className="authx-side">
        <span className="logo logo--lg"><small>Kim's</small><span>Royal Bloom</span></span>
        <p className="authx-quote">“Beads that carry a quiet glow — made by hand, made to be treasured.”</p>
        <ul className="authx-perks">
          <li><span>✦</span> Track every order in one place</li>
          <li><span>✦</span> Faster checkout with saved details</li>
          <li><span>✦</span> Save pieces to your wishlist</li>
        </ul>
      </aside>

      <div className="authx-card">
        {tab && (
          <div className="authx-tabs" data-active={tab}>
            <span className="authx-tabs-pill" aria-hidden="true" />
            <Link to="/account/login" className={tab === "login" ? "is-on" : ""}>Log in</Link>
            <Link to="/account/register" className={tab === "register" ? "is-on" : ""}>Create account</Link>
          </div>
        )}
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="h1 h1--page">{title}</h1>
        {sub && <p className="muted">{sub}</p>}
        {children}
        {foot && <div className="auth-foot">{foot}</div>}
        {isDemo && (
          <p className="demo-note">
            Demo mode — accounts are saved in this browser only, and Google sign-in is switched off, until the
            store is connected to Firebase.
          </p>
        )}
      </div>
    </div>
  </div>
);

export const IconField = ({ icon, label, ...input }) => {
  const Icon = icon;
  return (
  <label className="field">
    <span className="field-label">{label}</span>
    <span className="field-icon">
      <Icon size={17} />
      <input {...input} />
    </span>
  </label>
  );
};

const safeNext = (n) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export const Login = () => {
  const { signIn, resetPassword, user, ready } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ email: "", password: "" });
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Show why a Google sign-in didn't finish (it comes back here after the redirect).
  useEffect(() => {
    backend.takeAuthError().then((m) => m && setError(m));
  }, []);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (ready && user && mode === "login") return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "reset") {
        await resetPassword(form.email.trim());
        toast({ title: "Check your email", text: "We sent you a link to reset your password." });
        setMode("login");
      } else {
        await signIn({ email: form.email.trim(), password: form.password });
        navigate(next, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <AuthShell
      tab={mode === "login" ? "login" : null}
      eyebrow="My account"
      title={mode === "reset" ? <>Reset <em>password</em></> : <>Welcome <em>back</em></>}
      sub={mode === "reset" ? "Enter your email and we'll send you a reset link." : "Log in to see your orders and check out faster."}
      foot={
        <>
          New here? <Link to={`/account/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link>
        </>
      }
    >
      {mode === "login" && (
        <>
          <GoogleButton next={next} onError={setError} />
          <OrDivider label="or log in with email" />
        </>
      )}
      <form className="auth-form" onSubmit={submit}>
        <IconField icon={MailIcon} label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        {mode === "login" && (
          <IconField icon={LockIcon} label="Password" type="password" required autoComplete="current-password" value={form.password} onChange={set("password")} />
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn--full" disabled={busy}>
          <span>{busy ? "Please wait…" : mode === "reset" ? "Send reset link" : "Log in"}</span>
        </button>
        <button type="button" className="text-btn center" onClick={() => { setMode(mode === "reset" ? "login" : "reset"); setError(""); }}>
          {mode === "reset" ? "Back to log in" : "Forgot your password?"}
        </button>
      </form>
    </AuthShell>
  );
};

export const Register = () => {
  const { signUp, user, ready } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (ready && user && !sent) return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return setError("Use at least 8 characters for your password.");
    if (form.password !== form.confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError("");
    try {
      const { needsConfirm } = await signUp({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      if (needsConfirm) setSent(true);
      else navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (sent) {
    return (
      <AuthShell eyebrow="Almost done" title={<>Check your <em>email</em></>} sub={`We sent a confirmation link to ${form.email}. Open it to activate your account, then log in.`}>
        <Link to="/account/login" className="btn btn--full"><span>Go to log in</span></Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      tab="register"
      eyebrow="Join Royal Bloom"
      title={<>Create an <em>account</em></>}
      sub="Save your details and keep track of every order."
      foot={<>Already have an account? <Link to="/account/login">Log in</Link></>}
      image={assets.let2}
    >
      <GoogleButton next={next} onError={setError} />
      <OrDivider label="or sign up with email" />
      <form className="auth-form" onSubmit={submit}>
        <IconField icon={UserIcon} label="Full name" required maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} />
        <IconField icon={MailIcon} label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        <IconField icon={UserIcon} label="Phone / WhatsApp (optional)" type="tel" maxLength={30} autoComplete="tel" value={form.phone} onChange={set("phone")} />
        <div className="field-grid">
          <IconField icon={LockIcon} label="Password" type="password" required autoComplete="new-password" minLength={8} value={form.password} onChange={set("password")} />
          <IconField icon={LockIcon} label="Confirm password" type="password" required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn--full" disabled={busy}><span>{busy ? "Creating account…" : "Create account"}</span></button>
      </form>
    </AuthShell>
  );
};

export const ResetPassword = () => {
  const { updatePassword, user, setRecovering } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setError("Use at least 8 characters.");
    setBusy(true);
    try {
      await updatePassword(pw);
      setRecovering(false);
      toast({ title: "Password updated" });
      navigate("/account", { replace: true });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <AuthShell eyebrow="My account" title={<>New <em>password</em></>} sub={user ? "Choose a new password for your account." : "Open the reset link from your email to continue."}>
      {user && (
        <form className="auth-form" onSubmit={submit}>
          <IconField icon={LockIcon} label="New password" type="password" required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn--full" disabled={busy}><span>Save password</span></button>
        </form>
      )}
    </AuthShell>
  );
};
