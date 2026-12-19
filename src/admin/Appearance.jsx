// src/admin/Appearance.jsx — customise how the dashboard looks.
import React, { useEffect } from "react";
import { useTheme } from "../context/contexts";
import { CheckIcon, CloseIcon, MoonIcon, SunIcon } from "../Components/Icons";
import { ACCENTS } from "./prefs";

const Seg = ({ value, options, onChange, label }) => (
  <div className="ad-seg ad-seg--full" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button key={o.id} role="radio" aria-checked={value === o.id} className={value === o.id ? "is-on" : ""} onClick={() => onChange(o.id)}>
        {o.label}
      </button>
    ))}
  </div>
);

const Appearance = ({ open, onClose, prefs, update, reset }) => {
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const custom = !ACCENTS.some((a) => a.hex === prefs.accent);

  return (
    <div className={`ad-drawer ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <button className="ad-drawer-scrim" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <aside className="ad-drawer-panel" role="dialog" aria-label="Dashboard appearance">
        <header className="ad-drawer-head">
          <div>
            <h2>Appearance</h2>
            <p className="ad-muted">Make the dashboard yours. Saved to your account.</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </header>

        <section className="ad-ap">
          <h3>Accent colour</h3>
          <div className="ad-swatches">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                className={`ad-swatch ${prefs.accent === a.hex ? "is-on" : ""}`}
                style={{ "--sw": a.hex }}
                onClick={() => update({ accent: a.hex })}
                aria-label={a.id}
                title={a.id}
              >
                <i>{prefs.accent === a.hex && <CheckIcon size={14} />}</i>
                <span>{a.id}</span>
              </button>
            ))}
            <label className={`ad-swatch ad-swatch--custom ${custom ? "is-on" : ""}`} title="Pick any colour" style={{ "--sw": prefs.accent }}>
              <input type="color" value={prefs.accent} onChange={(e) => update({ accent: e.target.value })} />
              <i>{custom && <CheckIcon size={14} />}</i>
              <span>Custom</span>
            </label>
          </div>
        </section>

        <section className="ad-ap">
          <h3>Mode</h3>
          <div className="ad-seg ad-seg--full" role="radiogroup" aria-label="Mode">
            <button role="radio" aria-checked={theme === "light"} className={theme === "light" ? "is-on" : ""} onClick={(e) => theme !== "light" && toggleTheme(e)}>
              <SunIcon size={15} /> Light
            </button>
            <button role="radio" aria-checked={theme === "dark"} className={theme === "dark" ? "is-on" : ""} onClick={(e) => theme !== "dark" && toggleTheme(e)}>
              <MoonIcon size={15} /> Dark
            </button>
          </div>
        </section>

        <section className="ad-ap">
          <h3>Density</h3>
          <Seg label="Density" value={prefs.density} onChange={(v) => update({ density: v })} options={[{ id: "comfortable", label: "Comfortable" }, { id: "compact", label: "Compact" }]} />
        </section>

        <section className="ad-ap">
          <h3>Corners</h3>
          <Seg label="Corners" value={prefs.radius} onChange={(v) => update({ radius: v })} options={[{ id: "rounded", label: "Rounded" }, { id: "soft", label: "Soft" }, { id: "sharp", label: "Sharp" }]} />
        </section>

        <section className="ad-ap">
          <h3>Headings</h3>
          <Seg label="Headings" value={prefs.font} onChange={(v) => update({ font: v })} options={[{ id: "serif", label: "Elegant serif" }, { id: "sans", label: "Modern sans" }]} />
        </section>

        <section className="ad-ap">
          <h3>Effects</h3>
          <label className="ad-switch ad-switch--row">
            <span>Background glow</span>
            <input type="checkbox" checked={prefs.glow} onChange={(e) => update({ glow: e.target.checked })} />
            <i />
          </label>
          <label className="ad-switch ad-switch--row">
            <span>Animations</span>
            <input type="checkbox" checked={prefs.motion} onChange={(e) => update({ motion: e.target.checked })} />
            <i />
          </label>
        </section>

        <section className="ad-ap ad-ap-preview">
          <h3>Preview</h3>
          <div className="ad-preview">
            <div className="ad-preview-kpi"><span>Revenue</span><strong>₵2,480</strong><i /></div>
            <button className="btn btn--sm" tabIndex={-1}><span>Primary button</span></button>
            <span className="ad-pill">3</span>
          </div>
        </section>

        <footer className="ad-drawer-foot">
          <button className="btn btn--ghost btn--sm" onClick={reset}><span>Reset to default</span></button>
          <button className="btn btn--sm" onClick={onClose}><span>Done</span></button>
        </footer>
      </aside>
    </div>
  );
};

export default Appearance;
