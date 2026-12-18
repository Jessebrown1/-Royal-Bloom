// src/admin/Overview.jsx — dashboard home.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useStore } from "../context/contexts";
import { digitsOnly, fmtDate, money, reducedMotion } from "../lib/util";
import AreaChart from "./AreaChart";
import { LocalDataNote, StatusBadge } from "./shared";
import { STATUSES } from "./statuses";
import {
  BoxIcon, CoinIcon, PlusIcon, ReceiptIcon, TrendDownIcon, TrendUpIcon, UsersIcon,
} from "../Components/Icons";

const DAY = 86400000;

const useCountUp = (target, duration = 1300) => {
  const [v, setV] = useState(0);
  useEffect(() => {
    const d = reducedMotion() ? 0 : duration;
    let raf = 0;
    let start = 0;
    const tick = (t) => {
      if (!start) start = t;
      const p = d ? Math.min(1, (t - start) / d) : 1;
      setV(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
};

const pct = (cur, prev) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);

const Trend = ({ value }) => {
  if (value === null) return <span className="ad-trend ad-trend--flat">No earlier data</span>;
  const up = value >= 0;
  return (
    <span className={`ad-trend ${up ? "ad-trend--up" : "ad-trend--down"}`}>
      {up ? <TrendUpIcon size={13} /> : <TrendDownIcon size={13} />}
      {Math.abs(value).toFixed(value % 1 && Math.abs(value) < 10 ? 1 : 0)}%
    </span>
  );
};

const Kpi = ({ label, value, format, trend, icon, i }) => {
  const Icon = icon;
  const v = useCountUp(value);
  return (
    <div className="ad-kpi" style={{ "--i": i }}>
      <div className="ad-kpi-top">
        <span className="ad-kpi-label">{label}</span>
        <span className="ad-kpi-icon"><Icon size={18} /></span>
      </div>
      <strong>{format(v)}</strong>
      <div className="ad-kpi-foot">
        <Trend value={trend} />
        <small>vs previous 7 days</small>
      </div>
    </div>
  );
};

const ranges = [7, 14, 30];

const Overview = () => {
  const { orders, allProducts } = useStore();
  const { profile } = useAuth();
  const firstName = (profile?.name || "").split(" ")[0] || "there";
  const [now] = useState(() => Date.now());
  const [range, setRange] = useState(14);

  const live = useMemo(() => orders.filter((o) => o.status !== "cancelled"), [orders]);

  const kpi = useMemo(() => {
    const inWindow = (o, from, to) => o.createdAt >= now - from * DAY && o.createdAt < now - to * DAY;
    const cur = live.filter((o) => inWindow(o, 7, 0));
    const prev = live.filter((o) => inWindow(o, 14, 7));
    const sum = (list) => list.reduce((s, o) => s + o.subtotal, 0);
    const customers = (list) => new Set(list.map((o) => digitsOnly(o.customer.phone))).size;
    const avg = (list) => (list.length ? sum(list) / list.length : 0);
    return {
      revenue: sum(live),
      revenueTrend: pct(sum(cur), sum(prev)),
      orders: orders.length,
      ordersTrend: pct(cur.length, prev.length),
      customers: customers(live),
      customersTrend: pct(customers(cur), customers(prev)),
      aov: avg(live),
      aovTrend: pct(avg(cur), avg(prev)),
    };
  }, [live, orders, now]);

  const chart = useMemo(() => {
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: range }, (_, k) => {
      const start = today.getTime() - (range - 1 - k) * DAY;
      const dayOrders = live.filter((o) => o.createdAt >= start && o.createdAt < start + DAY);
      const d = new Date(start);
      return {
        key: start,
        label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        full: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
        value: dayOrders.reduce((s, o) => s + o.subtotal, 0),
        orders: dayOrders.length,
      };
    });
  }, [live, range, now]);
  const rangeTotal = chart.reduce((s, d) => s + d.value, 0);

  const top = useMemo(() => {
    const m = new Map();
    live.forEach((o) =>
      o.items.forEach((i) => {
        const cur = m.get(i.id) || { name: i.name, qty: 0, revenue: 0 };
        cur.qty += i.qty;
        cur.revenue += i.qty * i.price;
        m.set(i.id, cur);
      })
    );
    return [...m.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
  }, [live]);
  const topMax = top[0]?.[1].qty || 1;

  const lowStock = allProducts.filter((p) => p.stock <= 3).sort((a, b) => a.stock - b.stock).slice(0, 6);
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="ad-stack">
      <header className="ad-hello">
        <div>
          <p className="ad-hello-date">{new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2>{greeting}, <em>{firstName}</em></h2>
          <p className="ad-muted">Here's how Royal Bloom is doing.</p>
        </div>
        <div className="ad-hello-actions">
          <Link to="/admin/orders" className="btn btn--ghost btn--sm"><ReceiptIcon size={15} /><span>View orders</span></Link>
          <Link to="/admin/products?new=1" className="btn btn--sm"><PlusIcon size={15} /><span>Add product</span></Link>
        </div>
      </header>

      <LocalDataNote />

      <div className="ad-kpis">
        <Kpi i={0} label="Total revenue" value={kpi.revenue} format={money} trend={kpi.revenueTrend} icon={CoinIcon} />
        <Kpi i={1} label="Orders" value={kpi.orders} format={(v) => Math.round(v)} trend={kpi.ordersTrend} icon={ReceiptIcon} />
        <Kpi i={2} label="Customers" value={kpi.customers} format={(v) => Math.round(v)} trend={kpi.customersTrend} icon={UsersIcon} />
        <Kpi i={3} label="Average order" value={kpi.aov} format={money} trend={kpi.aovTrend} icon={BoxIcon} />
      </div>

      <div className="ad-grid-main">
        <section className="ad-card" style={{ "--i": 4 }}>
          <div className="ad-card-head">
            <div>
              <h2>Revenue</h2>
              <p className="ad-muted">
                <strong className="ad-strong">{money(rangeTotal)}</strong> in the last {range} days · excludes cancelled
              </p>
            </div>
            <div className="ad-seg" role="group" aria-label="Date range">
              {ranges.map((r) => (
                <button key={r} className={range === r ? "is-on" : ""} onClick={() => setRange(r)}>{r}D</button>
              ))}
            </div>
          </div>
          {live.length === 0 ? (
            <p className="ad-empty">No orders yet. Orders placed through checkout in this browser will show up here.</p>
          ) : (
            <AreaChart data={chart} />
          )}
        </section>

        <section className="ad-card" style={{ "--i": 5 }}>
          <div className="ad-card-head"><h2>Order status</h2></div>
          {orders.length === 0 ? (
            <p className="ad-empty">No orders yet.</p>
          ) : (
            <ul className="ad-status-list">
              {STATUSES.map((s) => {
                const count = orders.filter((o) => o.status === s.id).length;
                return (
                  <li key={s.id}>
                    <div className="ad-status-row">
                      <StatusBadge status={s.id} />
                      <b>{count}</b>
                    </div>
                    <div className="ad-bar"><i className={`ad-bar-fill ad-bar-fill--${s.id}`} style={{ "--w": `${(count / orders.length) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="ad-grid-main">
        <section className="ad-card" style={{ "--i": 6 }}>
          <div className="ad-card-head">
            <h2>Recent orders</h2>
            <Link to="/admin/orders" className="ad-link">View all →</Link>
          </div>
          {orders.length === 0 ? (
            <p className="ad-empty">No orders yet.</p>
          ) : (
            <ul className="ad-list">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <span className="ad-initial">{(o.customer.name || "?").trim().charAt(0).toUpperCase()}</span>
                  <div>
                    <strong>{o.customer.name}</strong>
                    <small>{o.id} · {fmtDate(o.createdAt)}</small>
                  </div>
                  <StatusBadge status={o.status} />
                  <b>{money(o.subtotal)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-card" style={{ "--i": 7 }}>
          <div className="ad-card-head"><h2>Top pieces</h2></div>
          {top.length === 0 ? (
            <p className="ad-empty">Best sellers appear once orders come in.</p>
          ) : (
            <ul className="ad-top-list">
              {top.map(([id, t], i) => (
                <li key={id}>
                  <div className="ad-status-row">
                    <span><span className="ad-rank">{i + 1}</span>{t.name}</span>
                    <b>{t.qty} sold</b>
                  </div>
                  <div className="ad-bar"><i className="ad-bar-fill" style={{ "--w": `${(t.qty / topMax) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="ad-card" style={{ "--i": 8 }}>
        <div className="ad-card-head">
          <h2>Stock alerts</h2>
          <Link to="/admin/products" className="ad-link">Manage products →</Link>
        </div>
        {lowStock.length === 0 ? (
          <p className="ad-empty">All products have healthy stock.</p>
        ) : (
          <div className="ad-stock-grid">
            {lowStock.map((p) => (
              <div key={p.id} className="ad-stock-card">
                <img src={p.image} alt="" />
                <div><strong>{p.name}</strong><small>#{p.id}</small></div>
                <span className={`ad-stock ${p.stock <= 0 ? "is-out" : "is-low"}`}>{p.stock <= 0 ? "Sold out" : `${p.stock} left`}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Overview;
