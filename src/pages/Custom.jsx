// src/pages/Custom.jsx — customers request a custom / personalised piece.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useStore, useToast } from "../context/contexts";
import { assets } from "../data/products";
import { buildRequestMessage, digitsOnly, fileToDataUrl, fmtDate, newRequestId, whatsappLink } from "../lib/util";
import { CheckIcon, CloseIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "../Components/Icons";

const TYPES = [
  { id: "Bracelet", cat: "bracelets", note: "Wrist stacks & singles" },
  { id: "Waist beads", cat: "waist-beads", note: "Classic or layered" },
  { id: "Anklet", cat: "anklets", note: "Light & summery" },
  { id: "Necklace", cat: "necklaces", note: "Beaded or with a charm" },
  { id: "Matching set", img: "let7", note: "For two, or a full set" },
  { id: "Something else", img: "let8", note: "Tell us your idea" },
];
const OCCASIONS = ["Everyday", "Gift", "Bridal / wedding", "Birthday", "Couple / matching", "Other"];
const MIXED = ["#d4af37", "#3d5f8f", "#a3283a", "#3f7a55", "#e79bb2", "#1c1c1c"];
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
  { id: "Mixed / surprise me", hex: "mixed" },
];
const BUDGETS = [
  { id: "Under ₵100", note: "Simple & sweet" },
  { id: "₵100 – ₵200", note: "Most popular" },
  { id: "₵200 – ₵400", note: "Premium beads" },
  { id: "₵400+", note: "Statement piece" },
  { id: "Not sure yet", note: "Advise me" },
];
const TIMING = [
  { id: "none", label: "No rush" },
  { id: "2w", label: "Within 2 weeks", days: 14 },
  { id: "date", label: "A specific date" },
];
const IDEAS = ["Add my initials", "Add a small charm", "Gold spacer beads", "Make it stretchy", "Matching one for my partner", "Gift-wrap it"];
const MAX_PHOTOS = 2;
const colourName = (hex) => COLOURS.find((c) => c.hex === hex)?.id || hex;
const isoIn = (days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

const Step = ({ n, title, text }) => (
  <li className="cx-step">
    <span>{n}</span>
    <div><strong>{title}</strong><p>{text}</p></div>
  </li>
);

// A section of the form: numbered, with a tick once it's filled in.
const Section = ({ n, title, hint, done, children }) => (
  <section className={`cx-sec ${done ? "is-done" : ""}`}>
    <header className="cx-sec-head">
      <span className="cx-sec-num">{done ? <CheckIcon size={15} /> : n}</span>
      <div>
        <h3>{title}</h3>
        {hint && <p>{hint}</p>}
      </div>
    </header>
    {children}
  </section>
);

// Live preview: a string of beads in the chosen colours, shaped by the type of piece.
const BeadPreview = ({ type, colours }) => {
  const shape = {
    "Waist beads": { rx: 92, ry: 58, n: 30, r: 6.5 },
    Anklet: { rx: 80, ry: 80, n: 22, r: 7.5 },
    Necklace: { rx: 84, ry: 92, n: 24, r: 7.5, charm: true },
  }[type] || { rx: 76, ry: 76, n: 16, r: 10.5 };
  const hexes = colours.flatMap((c) => (c === "mixed" ? MIXED : [c]));
  const palette = hexes.length ? hexes : ["#efe7da", "#d4af37", "#efe7da"];
  const ids = [...new Set(palette)];
  return (
    <svg viewBox="0 0 220 220" className={`cx-beads ${hexes.length ? "" : "is-empty"}`} aria-hidden="true">
      <defs>
        {ids.map((h) => (
          <radialGradient key={h} id={`cxb-${h.slice(1)}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="22%" stopColor={h} />
            <stop offset="100%" stopColor={h} stopOpacity="1" />
          </radialGradient>
        ))}
      </defs>
      <ellipse cx="110" cy="110" rx={shape.rx} ry={shape.ry} className="cx-beads-cord" />
      <g className="cx-beads-ring">
        {Array.from({ length: shape.n }, (_, i) => {
          const a = (i / shape.n) * Math.PI * 2 - Math.PI / 2;
          const h = palette[i % palette.length];
          return (
            <circle
              key={i}
              cx={110 + Math.cos(a) * shape.rx}
              cy={110 + Math.sin(a) * shape.ry}
              r={shape.r}
              fill={`url(#cxb-${h.slice(1)})`}
              style={{ "--i": i }}
            />
          );
        })}
      </g>
      {shape.charm && <path d="M110 205 l-9 -12 h18 z" className="cx-beads-charm" />}
    </svg>
  );
};

const CustomForm = ({ profile }) => {
  const { addRequest, settings, products } = useStore();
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
    timing: "none",
    neededBy: "",
    details: "",
    name: profile?.name || "",
    phone: profile?.phone || "",
    email: profile?.email || "",
  });
  const [twoWeeks] = useState(() => isoIn(14));
  const [photos, setPhotos] = useState([]);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const put = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggleColour = (c) =>
    setF((p) => ({ ...p, colours: p.colours.includes(c) ? p.colours.filter((x) => x !== c) : [...p.colours, c] }));
  const addIdea = (idea) =>
    setF((p) => ({ ...p, details: (p.details.trim() ? `${p.details.trim()}. ${idea}` : idea).slice(0, 1000) }));
  const setQty = (n) => put("quantity", Math.min(50, Math.max(1, n)));
  const typeImage = (t) =>
    t.img ? assets[t.img] : products.find((p) => p.category === t.cat)?.image || assets.let1;

  const readFiles = async (list) => {
    const files = [...(list || [])].filter((x) => x.type.startsWith("image/")).slice(0, MAX_PHOTOS - photos.length);
    try {
      const urls = await Promise.all(files.map((file) => fileToDataUrl(file, 800, 0.72)));
      setPhotos((p) => [...p, ...urls].slice(0, MAX_PHOTOS));
    } catch {
      toast({ title: "Couldn't read that photo", text: "Try a JPG or PNG." });
    }
  };
  const addPhotos = (e) => {
    readFiles(e.target.files);
    e.target.value = "";
  };

  const neededBy = f.timing === "2w" ? twoWeeks : f.timing === "date" ? f.neededBy : "";
  const steps = [
    !!f.type,
    f.colours.length > 0 || !!f.otherColours.trim() || !!f.size.trim(),
    !!f.budget,
    f.details.trim().length >= 10,
    !!f.name.trim() && digitsOnly(f.phone).length >= 9,
  ];
  const progress = Math.round((steps.filter(Boolean).length / steps.length) * 100);

  const submit = async (e) => {
    e.preventDefault();
    if (!f.type) return setError("Choose what you'd like us to make.");
    if (f.details.trim().length < 10) return setError("Tell us a little more about your idea (at least a sentence).");
    if (!f.name.trim()) return setError("Please add your name.");
    if (digitsOnly(f.phone).length < 9) return setError("Please enter a valid phone / WhatsApp number.");
    if (f.timing === "date" && !f.neededBy) return setError("Pick the date you need it by, or choose “No rush”.");
    setError("");
    setBusy(true);

    const colours = [...f.colours.map(colourName), ...(f.otherColours.trim() ? [f.otherColours.trim()] : [])];
    const request = {
      id: newRequestId(),
      createdAt: Date.now(),
      type: f.type,
      occasion: f.occasion,
      size: f.size.trim(),
      colours,
      quantity: Math.min(50, Math.max(1, Math.floor(Number(f.quantity) || 1))),
      budget: f.budget,
      neededBy,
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
        <BeadPreview type={sent.type} colours={f.colours} />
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
    <form className="cx-studio" onSubmit={submit} noValidate>
      <div className="cx-main" data-reveal style={{ "--d": "120ms" }}>
        {!profile && (
          <div className="guest-note">
            <span>
              <Link to="/account/login?next=/custom">Log in</Link> to track this request in your account — or just continue.
            </span>
          </div>
        )}

        <Section n="1" title="What should we make?" hint="Pick the piece — you can describe it in your own words later." done={steps[0]}>
          <div className="cx-types">
            {TYPES.map((t) => (
              <button
                type="button"
                key={t.id}
                className={`cx-type ${f.type === t.id ? "is-on" : ""}`}
                onClick={() => put("type", t.id)}
                aria-pressed={f.type === t.id}
              >
                <img src={typeImage(t)} alt="" loading="lazy" />
                <span className="cx-type-text">
                  <strong>{t.id}</strong>
                  <small>{t.note}</small>
                </span>
                <i className="cx-tick"><CheckIcon size={13} /></i>
              </button>
            ))}
          </div>
          <div className="cx-row">
            <div className="field">
              <span className="field-label">Occasion</span>
              <div className="chip-row">
                {OCCASIONS.map((o) => (
                  <button type="button" key={o} className={`chip ${f.occasion === o ? "chip--on" : ""}`} onClick={() => put("occasion", f.occasion === o ? "" : o)}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div className="field cx-qty-field">
              <span className="field-label">How many?</span>
              <div className="cx-qty">
                <button type="button" onClick={() => setQty(f.quantity - 1)} aria-label="Fewer" disabled={f.quantity <= 1}><MinusIcon size={16} /></button>
                <input type="number" min="1" max="50" value={f.quantity} onChange={(e) => setQty(Math.floor(Number(e.target.value) || 1))} aria-label="Quantity" />
                <button type="button" onClick={() => setQty(f.quantity + 1)} aria-label="More" disabled={f.quantity >= 50}><PlusIcon size={16} /></button>
              </div>
            </div>
          </div>
        </Section>

        <Section n="2" title="Colours & size" hint="Tap as many beads as you like — watch your piece change." done={steps[1]}>
          <div className="cx-swatches">
            {COLOURS.map((c) => {
              const on = f.colours.includes(c.hex);
              return (
                <button
                  type="button"
                  key={c.id}
                  className={`cx-swatch ${on ? "is-on" : ""}`}
                  onClick={() => toggleColour(c.hex)}
                  aria-pressed={on}
                >
                  <i className={c.hex === "mixed" ? "is-mixed" : ""} style={c.hex === "mixed" ? undefined : { "--bead": c.hex }} />
                  <span>{c.id}</span>
                </button>
              );
            })}
          </div>
          <div className="field-grid">
            <label className="field">
              <span className="field-label">Anything else?</span>
              <input maxLength={80} value={f.otherColours} onChange={set("otherColours")} placeholder="e.g. initials bead, cross charm" />
            </label>
            <label className="field">
              <span className="field-label">Size</span>
              <input maxLength={80} value={f.size} onChange={set("size")} placeholder="e.g. wrist 16 cm — or “not sure”" />
            </label>
          </div>
          <p className="cx-tip">Not sure of your size? Wrap a string around your wrist, waist or ankle and measure it with a ruler.</p>
        </Section>

        <Section n="3" title="Budget & timing" hint="Helps us suggest the right beads." done={steps[2]}>
          <div className="cx-budgets">
            {BUDGETS.map((b) => (
              <button type="button" key={b.id} className={`cx-budget ${f.budget === b.id ? "is-on" : ""}`} onClick={() => put("budget", b.id)} aria-pressed={f.budget === b.id}>
                <strong>{b.id}</strong>
                <small>{b.note}</small>
              </button>
            ))}
          </div>
          <div className="field">
            <span className="field-label">When do you need it?</span>
            <div className="cx-seg" role="radiogroup">
              {TIMING.map((t) => (
                <button type="button" role="radio" aria-checked={f.timing === t.id} key={t.id} className={f.timing === t.id ? "is-on" : ""} onClick={() => put("timing", t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            {f.timing === "date" && (
              <input className="cx-date" type="date" min={today} value={f.neededBy} onChange={set("neededBy")} aria-label="Needed by" />
            )}
          </div>
        </Section>

        <Section n="4" title="Describe your idea" hint="Style, names or initials, who it's for — the more the better." done={steps[3]}>
          <div className="cx-ideas">
            {IDEAS.map((i) => (
              <button type="button" key={i} className="cx-idea" onClick={() => addIdea(i)}>
                <PlusIcon size={12} />{i}
              </button>
            ))}
          </div>
          <label className="field">
            <textarea rows="5" maxLength={1000} value={f.details} onChange={set("details")} placeholder="e.g. A black onyx bracelet with gold spacers and the letter K…" aria-label="Details" />
            <small className="cx-count">{f.details.length}/1000</small>
          </label>
          <div
            className={`cx-drop ${drag ? "is-drag" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); readFiles(e.dataTransfer.files); }}
          >
            {photos.map((src, i) => (
              <div key={i} className="cx-photo">
                <img src={src} alt={`Inspiration ${i + 1}`} />
                <button type="button" aria-label="Remove photo" onClick={() => setPhotos((p) => p.filter((_, k) => k !== i))}>
                  <CloseIcon size={14} />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="cx-drop-add">
                <input type="file" accept="image/*" multiple hidden onChange={addPhotos} />
                <span className="cx-drop-icon"><PlusIcon size={20} /></span>
                <strong>Add inspiration photos</strong>
                <small>Tap or drop · up to {MAX_PHOTOS}</small>
              </label>
            )}
          </div>
        </Section>

        <Section n="5" title="Your details" hint="We'll reply on WhatsApp." done={steps[4]}>
          <div className="field-grid">
            <label className="field">
              <span className="field-label">Name</span>
              <input maxLength={80} value={f.name} onChange={set("name")} autoComplete="name" />
            </label>
            <label className="field">
              <span className="field-label">Phone / WhatsApp</span>
              <input type="tel" maxLength={30} value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="+233 …" />
            </label>
          </div>
          <label className="field">
            <span className="field-label">Email (optional)</span>
            <input type="email" maxLength={200} value={f.email} onChange={set("email")} autoComplete="email" />
          </label>
        </Section>
      </div>

      <aside className="cx-side" data-reveal style={{ "--d": "220ms" }}>
        <div className="cx-card">
          <div className="cx-card-top">
            <p className="eyebrow">Your piece</p>
            <span className="cx-pct">{progress}%</span>
          </div>
          <div className="cx-meter"><i style={{ width: `${progress}%` }} /></div>
          <div className="cx-stage">
            <BeadPreview type={f.type} colours={f.colours} />
            <span className="cx-stage-label">{f.type || "Choose a piece"}{f.quantity > 1 ? ` × ${f.quantity}` : ""}</span>
          </div>
          <dl className="cx-sum">
            <dt>Colours</dt>
            <dd>{[...f.colours.map(colourName), f.otherColours.trim()].filter(Boolean).join(", ") || "—"}</dd>
            <dt>Occasion</dt><dd>{f.occasion || "—"}</dd>
            <dt>Size</dt><dd>{f.size.trim() || "—"}</dd>
            <dt>Budget</dt><dd>{f.budget || "—"}</dd>
            <dt>Needed</dt><dd>{neededBy ? fmtDate(new Date(neededBy).getTime()) : "No rush"}</dd>
          </dl>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn--wa btn--full btn--lg" disabled={busy}>
            <WhatsAppIcon size={18} />
            <span>{busy ? "Sending…" : "Send my request"}</span>
          </button>
          <p className="fine center">Free quote on WhatsApp · no payment until you're happy.</p>
        </div>
      </aside>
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
