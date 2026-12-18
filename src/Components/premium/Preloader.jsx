// src/Components/premium/Preloader.jsx — a small loading screen.
// Stays up until the fonts and the catalog are ready (at least 0.5 s so it
// doesn't flash, at most 3 s so a slow connection never blocks the shop).
import React, { useEffect, useState } from "react";
import { useStore } from "../../context/contexts";
import { reducedMotion } from "../../lib/util";

const MIN_MS = 500;
const MAX_MS = 3000;

// A beaded bracelet drawn in SVG: cord + 14 glossy beads + a gold charm.
const BEADS = 14;
const PATTERN = ["gold", "onyx", "pearl", "onyx", "blue", "onyx", "pearl"];
const Bracelet = () => (
  <svg className="bracelet" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <radialGradient id="bd-gold" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fff3c9" /><stop offset="45%" stopColor="#e0b864" /><stop offset="100%" stopColor="#8a6424" /></radialGradient>
      <radialGradient id="bd-onyx" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#8b8b8b" /><stop offset="40%" stopColor="#2b2b2b" /><stop offset="100%" stopColor="#050505" /></radialGradient>
      <radialGradient id="bd-pearl" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#ffffff" /><stop offset="55%" stopColor="#e7e4de" /><stop offset="100%" stopColor="#a9a49b" /></radialGradient>
      <radialGradient id="bd-blue" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#cfe0f5" /><stop offset="45%" stopColor="#5b7fae" /><stop offset="100%" stopColor="#223a5e" /></radialGradient>
    </defs>
    <g className="bracelet-spin">
      <circle className="bracelet-cord" cx="60" cy="60" r="38" pathLength="1" />
      {Array.from({ length: BEADS }, (_, i) => {
        const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
        return (
          <circle
            key={i}
            className="bead"
            cx={60 + 38 * Math.cos(a)}
            cy={60 + 38 * Math.sin(a)}
            r="7"
            fill={`url(#bd-${PATTERN[i % PATTERN.length]})`}
            style={{ "--i": i }}
          />
        );
      })}
    </g>
    <g className="bracelet-charm">
      <line x1="60" y1="98" x2="60" y2="106" />
      <circle cx="60" cy="110" r="6.5" fill="url(#bd-gold)" />
    </g>
  </svg>
);

const Preloader = () => {
  const { productsReady } = useStore();
  const [fontsReady, setFontsReady] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    document.body.classList.add("is-loading");
    const fonts = document.fonts?.ready ?? Promise.resolve();
    fonts.then(() => setFontsReady(true));
    const t1 = setTimeout(() => setMinDone(true), reducedMotion() ? 0 : MIN_MS);
    const t2 = setTimeout(() => setTimedOut(true), MAX_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const done = timedOut || (minDone && fontsReady && productsReady);

  useEffect(() => {
    if (!done) return;
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
    const t = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;

  return (
    <div className={`mini-loader ${done ? "is-done" : ""}`} role="status" aria-live="polite" aria-label="Loading Kim's Royal Bloom">
      <div className="mini-loader-card">
        <Bracelet />
        <p className="mini-loader-name">Stringing your beads…</p>
      </div>
    </div>
  );
};

export default Preloader;
