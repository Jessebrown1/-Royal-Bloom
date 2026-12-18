// src/Components/premium/PremiumEffects.jsx
// Scroll reveals, parallax, magnetic buttons and scroll-to-top on navigation.
import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { reducedMotion } from "../../lib/util";

// The page the visitor first landed on (covered by the loading screen, so no veil).
const firstPath = window.location.pathname;
let leftFirstPage = false;

const PremiumEffects = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (pathname !== firstPath) leftFirstPage = true;
  }, [pathname]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-revealed");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    );
    const scan = () =>
      document.querySelectorAll("[data-reveal]:not(.is-revealed)").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      document.querySelectorAll("[data-parallax]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const speed = parseFloat(el.dataset.parallax) || 0.1;
        el.style.setProperty("--par", ((r.top + r.height / 2 - vh / 2) * -speed).toFixed(1));
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const t = setTimeout(update, 60);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let active = null;
    const onMove = (e) => {
      const el = e.target.closest?.(".magnetic");
      if (active && active !== el) active.style.transform = "";
      active = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate3d(${x * 0.2}px, ${y * 0.3}px, 0)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Remember where the visitor tapped, so the next page opens from that spot.
  useEffect(() => {
    const root = document.documentElement;
    const onDown = (e) => {
      root.style.setProperty("--tx", `${e.clientX}px`);
      root.style.setProperty("--ty", `${e.clientY}px`);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  // Page transition: the new page is revealed through a growing circle (with a
  // thin gold rim) from the tap point. Only when the page itself changes — not
  // when just the Shop filters in the URL change.
  if (pathname === firstPath && !leftFirstPage) return null;
  return <div key={pathname} className="route-iris" aria-hidden="true" />;
};

export default PremiumEffects;
