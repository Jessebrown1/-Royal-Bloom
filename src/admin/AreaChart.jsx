// src/admin/AreaChart.jsx — single-series revenue area chart with crosshair tooltip.
import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { money } from "../lib/util";

const H = 260;
const PAD = { top: 18, right: 12, bottom: 30, left: 52 };

const niceMax = (v) => {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};

// Smooth path through points (cardinal-style, clamped so it never dips below 0).
const smooth = (pts, floor) =>
  pts.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${d} C${cx},${Math.min(py, floor)} ${cx},${Math.min(y, floor)} ${x},${y}`;
  }, "");

const AreaChart = ({ data }) => {
  const wrapRef = useRef(null);
  const gid = useId().replace(/:/g, "");
  const [w, setW] = useState(640);
  const [hover, setHover] = useState(-1);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  const n = data.length;
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const innerW = w - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const base = PAD.top + innerH;
  const x = (i) => PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v) => PAD.top + innerH - (v / max) * innerH;
  const pts = data.map((d, i) => [x(i), y(d.value)]);
  const line = smooth(pts, base);
  const area = `${line} L${x(n - 1)},${base} L${x(0)},${base} Z`;
  const ticks = [0, max / 2, max];
  const every = Math.max(1, Math.ceil(n / 7));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = e.clientX - r.left - PAD.left;
    setHover(Math.max(0, Math.min(n - 1, Math.round((rel / innerW) * (n - 1)))));
  };

  const hd = hover >= 0 ? data[hover] : null;

  return (
    <div className="chart" ref={wrapRef}>
      <svg key={n} width={w} height={H} role="img" aria-label={`Revenue per day, last ${n} days`}>
        <defs>
          <linearGradient id={`fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="chart-stop-a" />
            <stop offset="100%" className="chart-stop-b" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={PAD.left - 12} y={y(t) + 4} className="chart-axis" textAnchor="end">{money(t)}</text>
          </g>
        ))}
        {data.map((d, i) =>
          i % every === 0 || i === n - 1 ? (
            <text key={d.key} x={x(i)} y={H - 8} className="chart-axis" textAnchor="middle">{d.label}</text>
          ) : null
        )}
        <path d={area} fill={`url(#fill-${gid})`} className="chart-area" />
        <path d={line} className="chart-line" pathLength="1" />
        {hd && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={base} className="chart-cross" />
            <circle cx={x(hover)} cy={y(hd.value)} r="5.5" className="chart-dot" />
          </g>
        )}
        <rect
          x={PAD.left - 10}
          y={PAD.top}
          width={innerW + 20}
          height={innerH}
          fill="transparent"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(-1)}
        />
      </svg>
      {hd && (
        <div
          className="chart-tip"
          style={{
            left: Math.min(w - 156, Math.max(0, x(hover) - 78)),
            top: Math.max(0, y(hd.value) - 74),
          }}
        >
          <span>{hd.full}</span>
          <strong>{money(hd.value)}</strong>
          <span>{hd.orders} {hd.orders === 1 ? "order" : "orders"}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>Revenue per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}><th>{d.full}</th><td>{money(d.value)}</td><td>{d.orders} orders</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AreaChart;
