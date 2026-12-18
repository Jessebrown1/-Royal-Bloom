// src/pages/Custom.jsx — customers request a custom / personalised piece.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useStore, useToast } from "../context/contexts";
import { assets } from "../data/products";
import { buildRequestMessage, digitsOnly, fileToDataUrl, newRequestId, whatsappLink } from "../lib/util";
import { CheckIcon, CloseIcon, PlusIcon, WhatsAppIcon } from "../Components/Icons";

const TYPES = ["Bracelet", "Waist beads", "Anklet", "Necklace", "Matching set", "Something else"];
const OCCASIONS = ["Everyday", "Gift", "Bridal / wedding", "Birthday", "Couple / matching", "Other"];
const COLOURS = [
  { id: "Gold", hex: "#d4af37" },
  { id: "Silver", hex: "#c0c4c8" },
  { id: "Black onyx", hex: "#1c1c1c" },
  { id: "Pearl / white", hex: "#f3efe6" },
  { id: "Blue", hex: "#3d5f8f" },
  { id: "Green", hex: "#3f7a55" },
  { id: "Red", hex: "#a3283a" },
  { id: "Pink", hex: "#e79bb2" },
  { id: "Tiger eye", hex: "#9a6a2f" },
  { id: "Mixed / surprise me", hex: "conic-gradient(#d4af37, #3d5f8f, #a3283a, #3f7a55, #d4af37)" },
];
const BUDGETS = ["Under ₵100", "₵100 – ₵200", "₵200 – ₵400", "₵400+", "Not sure yet"];
const MAX_PHOTOS = 2;

const Step = ({ n, title, text }) => (
  <li className="cx-step">
    <span>{n}</span>
    <div><strong>{title}</strong><p>{text}</p></div>
  </li>
);

const CustomForm = ({ profile }) => {
  const { addRequest, settings } = useStore();
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({
    type: "",
    occasion: "",
    size: "",
    colours: [],
    otherColours: "",
    quantity: 1,
    budget: "",
    neededBy: "",
    details: "",
    name: profile?.name || "",
    phone: profile?.phone || "",
    email: profile?.email || "",
  });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const toggleColour = (c) =>
    setF((p) => ({ ...p, colours: p.colours.includes(c) ? p.colours.filter((x) => x !== c) : [...p.colours, c] }));

  const addPhotos = async (e) => {
    const files = [...(e.target.files || [])].slice(0, MAX_PHOTOS - photos.length);
    e.target.value = "";
    try {
      const urls = await Promise.all(files.map((file) => fileToDataUrl(file, 800, 0.72)));
      setPhotos((p) => [...p, ...urls].slice(0, MAX_PHOTOS));
    } catch {
      toast({ title: "Couldn't read that photo", text: "Try a JPG or PNG." });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!f.type) return setError("Choose what you'd like us to make.");
    if (f.details.trim().length < 10) return setError("Tell us a little more about your idea (at least a sentence).");
    if (digitsOnly(f.phone).length < 9) return setError("Please enter a valid phone / WhatsApp number.");
    setError("");
    setBusy(true);

    const colours = [...f.colours, ...(f.otherColours.trim() ? [f.otherColours.trim()] : [])];
    const request = {
      id: newRequestId(),
      createdAt: Date.now(),
      type: f.type,
      occasion: f.occasion,
      size: f.size.trim(),
      colours,
      quantity: Math.min(50, Math.max(1, Math.floor(Number(f.quantity) || 1))),
      budget: f.budget,
      neededBy: f.neededBy,
      details: f.details.trim(),
      photos,
      contact: { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() },
    };

    // Open WhatsApp straight away (in the click) so pop-up blockers allow it.
    const url = whatsappLink(settings.whatsapp, buildRequestMessage(request));
    const win = window.open(url, "_blank");
    if (win) win.opener = null;

    try {
      await addRequest(request);
      setSent({ ...request, url });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(`Your message opened in WhatsApp, but we couldn't save the request: ${err.message}`);
    }
    setBusy(false);
    if (!win) window.location.href = url;
  };

  if (sent) {
    return (
      <div className="cx-done" data-reveal>
        <span className="order-check"><CheckIcon size={28} /></span>
        <p className="eyebrow">Request {sent.id}</p>
        <h2 className="h2">We've got your <em>idea</em></h2>
        <p className="muted">
          Your request was saved and written into WhatsApp — press <strong>send</strong> in the chat
          {sent.photos.length ? " and attach your inspiration photos there too" : ""}. We'll reply
          with a quote and timing.
        </p>
        <div className="order-actions">
          <a href={sent.url} target="_blank" rel="noreferrer" className="btn btn--wa">
            <WhatsAppIcon size={17} /><span>Open WhatsApp again</span>
          </a>
          {profile ? (
            <Link to="/account" className="btn btn--ghost"><span>Track in my account</span></Link>
          ) : (
            <button className="btn btn--ghost" onClick={() => setSent(null)}><span>Send another</span></button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form className="cx-form" onSubmit={submit} data-reveal style={{ "--d": "120ms" }}>
      {!profile && (
        <div className="guest-note">
          <span>
            <Link to="/account/login?next=/custom">Log in</Link> to track this request in your account — or just continue.
          </span>
        </div>
      )}

      <fieldset>
        <legend>1. What should we make?</legend>
        <div className="chip-row">
          {TYPES.map((t) => (
            <button type="button" key={t} className={`chip ${f.type === t ? "chip--on" : ""}`} onClick={() => setF((p) => ({ ...p, type: t }))}>
              {t}
            </button>
          ))}
        </div>
        <div className="field-grid">
          <label className="field">
            <span className="field-label">Occasion</span>
            <select value={f.occasion} onChange={set("occasion")}>
              <option value="">Choose (optional)</option>
              {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label">How many?</span>
            <input type="number" min="1" max="50" value={f.quantity} onChange={set("quantity")} />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>2. Size & colours</legend>
        <label className="field">
          <span className="field-label">Size</span>
          <input maxLength={80} value={f.size} onChange={set("size")} placeholder="e.g. wrist 16 cm, waist 30 in — or “not sure”" />
          <small className="field-hint">Wrap a string around your wrist, waist or ankle and measure it with a ruler.</small>
        </label>
        <div className="field">
          <span className="field-label">Colours & beads</span>
          <div className="cx-swatches">
            {COLOURS.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`cx-swatch ${f.colours.includes(c.id) ? "is-on" : ""}`}
                onClick={() => toggleColour(c.id)}
                aria-pressed={f.colours.includes(c.id)}
              >
                <i style={{ background: c.hex }} />
                {c.id}
              </button>
            ))}
          </div>
          <input maxLength={80} value={f.otherColours} onChange={set("otherColours")} placeholder="Anything else? e.g. initials bead, cross charm" />
        </div>
      </fieldset>

      <fieldset>
        <legend>3. Budget & timing</legend>
        <div className="chip-row">
          {BUDGETS.map((b) => (
            <button type="button" key={b} className={`chip ${f.budget === b ? "chip--on" : ""}`} onClick={() => setF((p) => ({ ...p, budget: b }))}>
              {b}
            </button>
          ))}
        </div>
        <label className="field">
          <span className="field-label">Needed by</span>
          <input type="date" min={today} value={f.neededBy} onChange={set("neededBy")} />
          <small className="field-hint">Optional — tell us if it's for a date.</small>
        </label>
      </fieldset>

      <fieldset>
        <legend>4. Describe your idea</legend>
        <label className="field">
          <span className="field-label">Details</span>
          <textarea required rows="5" maxLength={1000} value={f.details} onChange={set("details")} placeholder="Style, beads you love, a name or initials, who it's for…" />
          <small className="field-hint">{f.details.length}/1000</small>
        </label>
        <div className="field">
          <span className="field-label">Inspiration photos (optional, up to {MAX_PHOTOS})</span>
          <div className="cx-photos">
            {photos.map((src, i) => (
              <div key={i} className="cx-photo">
                <img src={src} alt={`Inspiration ${i + 1}`} />
                <button type="button" aria-label="Remove photo" onClick={() => setPhotos((p) => p.filter((_, k) => k !== i))}>
                  <CloseIcon size={14} />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="cx-photo cx-photo--add">
                <input type="file" accept="image/*" multiple hidden onChange={addPhotos} />
                <PlusIcon size={20} />
                <span>Add photo</span>
              </label>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>5. Your details</legend>
        <div className="field-grid">
          <label className="field">
            <span className="field-label">Name</span>
            <input required maxLength={80} value={f.name} onChange={set("name")} autoComplete="name" />
          </label>
          <label className="field">
            <span className="field-label">Phone / WhatsApp</span>
            <input required type="tel" maxLength={30} value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="+233 …" />
          </label>
        </div>
        <label className="field">
          <span className="field-label">Email (optional)</span>
          <input type="email" maxLength={200} value={f.email} onChange={set("email")} autoComplete="email" />
        </label>
      </fieldset>

      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn--wa btn--full btn--lg" disabled={busy}>
        <WhatsAppIcon size={18} />
        <span>{busy ? "Sending…" : "Send my request"}</span>
      </button>
      <p className="fine center">We'll reply on WhatsApp with a quote and timing — no payment until you're happy.</p>
    </form>
  );
};

const Custom = () => {
  const { profile, ready } = useAuth();

  return (
    <div className="wrap page-pad cx">
      <header className="cx-head">
        <div className="cx-intro">
          <p className="eyebrow load-in">Made for you</p>
          <h1 className="h1 h1--page">
            <span className="line-mask"><span>Design your</span></span>
            <br />
            <span className="line-mask"><em>own piece</em></span>
          </h1>
          <p className="muted load-in" style={{ "--d": "300ms" }}>
            Custom sizes, your favourite colours, names and initials, matching sets for two —
            tell us what you're dreaming of and we'll string it by hand.
          </p>
          <ol className="cx-steps load-in" style={{ "--d": "420ms" }}>
            <Step n="1" title="Tell us your idea" text="Fill in the form — photos help." />
            <Step n="2" title="Get a quote" text="We reply on WhatsApp with price and timing." />
            <Step n="3" title="We make it" text="Hand-strung and polished, just for you." />
          </ol>
        </div>
        <div className="cx-visual load-in" style={{ "--d": "200ms" }}>
          <img src={assets.let2} alt="A hand-strung custom bracelet" loading="lazy" />
          <img src={assets.let5} alt="" loading="lazy" />
        </div>
      </header>

      {ready && <CustomForm key={profile?.id || "guest"} profile={profile} />}
    </div>
  );
};

export default Custom;
