// src/admin/Overview.jsx — dashboard home.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useStore } from "../context/contexts";
import { digitsOnly, fmtDate, money, reducedMotion, whatsappLink } from "../lib/util";
import { categories } from "../data/products";
import { REQUEST_STATUSES } from "./statuses";
import AreaChart from "./AreaChart";
import { LocalDataNote, StatusBadge } from "./shared";
import { STATUSES } from "./statuses";
import {
  BoxIcon, CheckIcon, CoinIcon, PlusIcon, ReceiptIcon, SparkIcon, TrendDownIcon, TrendUpIcon, UsersIcon, WhatsAppIcon,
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
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const since = (t, now) => {
  const h = Math.round((now - t) / 3600000);
  return h < 1 ? "under an hour" : h < 24 ? `${h} h` : `${Math.round(h / 24)} d`;
};
const intlPhone = (phone) => {
  const d = digitsOnly(phone);
  return d.length === 10 && d.startsWith("0") ? `233${d.slice(1)}` : d;
};

const Mini = ({ label, value, hint, tone, to, i }) => {
  const body = (
    <>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </>
  );
  return to ? (
    <Link to={to} className={`ad-mini ${tone ? `ad-mini--${tone}` : ""}`} style={{ "--i": i }}>{body}</Link>
  ) : (
    <div className={`ad-mini ${tone ? `ad-mini--${tone}` : ""}`} style={{ "--i": i }}>{body}</div>
  );
};

const Overview = () => {
  const { orders, allProducts, requests } = useStore();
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

  // ---------- Deeper insights ----------
  const insights = useMemo(() => {
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const today = live.filter((o) => o.createdAt >= dayStart.getTime());
    const pendingList = orders.filter((o) => o.status === "pending").sort((a, b) => a.createdAt - b.createdAt);
    const newReq = requests.filter((r) => r.status === "new");
    const soldOut = allProducts.filter((p) => p.stock <= 0);
    const low = allProducts.filter((p) => p.stock > 0 && p.stock <= 3);
    const hidden = allProducts.filter((p) => p.active === false);

    // Sales by category
    const catOf = new Map(allProducts.map((p) => [p.id, p.category]));
    const byCat = new Map(categories.map((c) => [c.id, { label: c.label, revenue: 0, qty: 0 }]));
    live.forEach((o) =>
      (o.items || []).forEach((i) => {
        const c = byCat.get(catOf.get(i.id)) || byCat.get("__other") || byCat.set("__other", { label: "Other", revenue: 0, qty: 0 }).get("__other");
        c.revenue += i.qty * i.price;
        c.qty += i.qty;
      })
    );
    const cats = [...byCat.values()].filter((c) => c.qty > 0 || c.label !== "Other").sort((a, b) => b.revenue - a.revenue);
    const catTotal = cats.reduce((s, c) => s + c.revenue, 0);

    // Delivery vs pickup, and where orders go
    const delivery = live.filter((o) => o.customer?.method === "delivery").length;
    const pickup = live.filter((o) => o.customer?.method === "pickup").length;
    const areas = new Map();
    live.forEach((o) => {
      const a = (o.customer?.area || "").trim();
      if (o.customer?.method === "delivery" && a) areas.set(a, (areas.get(a) || 0) + 1);
    });
    const topAreas = [...areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

    // Busiest days of the week
    const days = WEEKDAYS.map((label) => ({ label, orders: 0 }));
    live.forEach((o) => {
      days[(new Date(o.createdAt).getDay() + 6) % 7].orders += 1;
    });
    const dayMax = Math.max(1, ...days.map((d) => d.orders));

    // Customers
    const people = new Map();
    live.forEach((o) => {
      const key = digitsOnly(o.customer?.phone) || o.customer?.name;
      if (!key) return;
      const c = people.get(key) || { name: o.customer?.name || "Customer", phone: o.customer?.phone || "", orders: 0, spend: 0, last: 0 };
      c.orders += 1;
      c.spend += o.subtotal || 0;
      c.last = Math.max(c.last, o.createdAt);
      people.set(key, c);
    });
    const customers = [...people.values()];
    const topCustomers = customers.sort((a, b) => b.spend - a.spend).slice(0, 5);
    const repeat = customers.filter((c) => c.orders > 1).length;

    const itemsSold = live.reduce((s, o) => s + (o.items || []).reduce((t, i) => t + i.qty, 0), 0);
    const cancelled = orders.filter((o) => o.status === "cancelled").length;
    const units = allProducts.reduce((s, p) => s + Math.max(0, Number(p.stock) || 0), 0);
    const stockValue = allProducts.reduce((s, p) => s + Math.max(0, Number(p.stock) || 0) * (Number(p.price) || 0), 0);

    // Activity feed
    const feed = [
      ...orders.map((o) => ({ id: `o${o.id}`, at: o.createdAt, kind: "order", title: `${o.customer?.name || "Customer"} placed an order`, text: `${o.id} · ${money(o.subtotal)}`, status: o.status, to: "/admin/orders" })),
      ...requests.map((r) => ({ id: `r${r.id}`, at: r.createdAt, kind: "request", title: `${r.contact?.name || "Customer"} requested a custom ${String(r.type || "piece").toLowerCase()}`, text: r.id, to: "/admin/requests" })),
    ].sort((a, b) => b.at - a.at).slice(0, 8);

    return {
      todayRevenue: today.reduce((s, o) => s + o.subtotal, 0),
      todayOrders: today.length,
      pendingList,
      newReq,
      soldOut,
      low,
      hidden,
      cats,
      catTotal,
      delivery,
      pickup,
      topAreas,
      days,
      dayMax,
      topCustomers,
      repeatRate: customers.length ? Math.round((repeat / customers.length) * 100) : 0,
      itemsSold,
      cancelRate: orders.length ? Math.round((cancelled / orders.length) * 100) : 0,
      units,
      stockValue,
      liveProducts: allProducts.length - hidden.length,
      feed,
    };
  }, [live, orders, requests, allProducts, now]);
  const reqCounts = REQUEST_STATUSES.map((s) => ({ ...s, n: requests.filter((r) => r.status === s.id).length }));
  const attention = [
    insights.pendingList.length > 0 && {
      tone: "warn",
      icon: ReceiptIcon,
      title: `${insights.pendingList.length} order${insights.pendingList.length > 1 ? "s" : ""} waiting to be confirmed`,
      text: `Oldest has waited ${since(insights.pendingList[0].createdAt, now)}`,
      to: "/admin/orders",
    },
    insights.newReq.length > 0 && {
      tone: "info",
      icon: SparkIcon,
      title: `${insights.newReq.length} new custom request${insights.newReq.length > 1 ? "s" : ""}`,
      text: "Send a quote on WhatsApp",
      to: "/admin/requests",
    },
    insights.soldOut.length > 0 && {
      tone: "crit",
      icon: BoxIcon,
      title: `${insights.soldOut.length} piece${insights.soldOut.length > 1 ? "s" : ""} sold out`,
      text: insights.soldOut.slice(0, 3).map((p) => p.name).join(", "),
      to: "/admin/products",
    },
    insights.low.length > 0 && {
      tone: "warn",
      icon: BoxIcon,
      title: `${insights.low.length} piece${insights.low.length > 1 ? "s" : ""} running low`,
      text: insights.low.slice(0, 3).map((p) => `${p.name} (${p.stock})`).join(", "),
      to: "/admin/products",
    },
    insights.hidden.length > 0 && {
      tone: "muted",
      icon: BoxIcon,
      title: `${insights.hidden.length} hidden product${insights.hidden.length > 1 ? "s" : ""}`,
      text: "Not visible in the shop",
      to: "/admin/products",
    },
  ].filter(Boolean);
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

      <div className="ad-minis">
        <Mini i={0} label="Today's revenue" value={money(insights.todayRevenue)} hint={`${insights.todayOrders} order${insights.todayOrders === 1 ? "" : "s"} today`} />
        <Mini i={1} label="To confirm" value={insights.pendingList.length} hint="Pending orders" tone={insights.pendingList.length ? "warn" : ""} to="/admin/orders" />
        <Mini i={2} label="New requests" value={insights.newReq.length} hint="Custom orders" tone={insights.newReq.length ? "info" : ""} to="/admin/requests" />
        <Mini i={3} label="Items sold" value={insights.itemsSold} hint={`Repeat customers ${insights.repeatRate}%`} />
        <Mini i={4} label="Cancellations" value={`${insights.cancelRate}%`} hint="Of all orders" tone={insights.cancelRate >= 20 ? "crit" : ""} />
      </div>

      <section className="ad-card ad-attn-card" style={{ "--i": 1 }}>
        <div className="ad-card-head"><h2>Needs attention</h2></div>
        {attention.length === 0 ? (
          <p className="ad-allclear"><span><CheckIcon size={16} /></span> All clear — no pending orders, requests or stock problems.</p>
        ) : (
          <ul className="ad-attn">
            {attention.map((a) => (
              <li key={a.title}>
                <Link to={a.to} className={`ad-attn-item ad-attn-item--${a.tone}`}>
                  <span className="ad-attn-ic"><a.icon size={17} /></span>
                  <span><strong>{a.title}</strong><small>{a.text}</small></span>
                  <em>Open →</em>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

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

      <div className="ad-grid-3">
        <section className="ad-card" style={{ "--i": 8 }}>
          <div className="ad-card-head"><div><h2>Sales by category</h2><p className="ad-muted">Revenue share · excludes cancelled</p></div></div>
          {insights.catTotal === 0 ? (
            <p className="ad-empty">Category sales appear once orders come in.</p>
          ) : (
            <ul className="ad-top-list">
              {insights.cats.map((c) => (
                <li key={c.label}>
                  <div className="ad-status-row">
                    <span>{c.label}</span>
                    <b>{money(c.revenue)} <small className="ad-muted">· {Math.round((c.revenue / insights.catTotal) * 100)}%</small></b>
                  </div>
                  <div className="ad-bar"><i className="ad-bar-fill" style={{ "--w": `${(c.revenue / insights.catTotal) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-card" style={{ "--i": 9 }}>
          <div className="ad-card-head"><div><h2>Delivery & pickup</h2><p className="ad-muted">How customers receive orders</p></div></div>
          {insights.delivery + insights.pickup === 0 ? (
            <p className="ad-empty">No orders yet.</p>
          ) : (
            <>
              <div className="ad-split" role="img" aria-label={`${insights.delivery} delivery, ${insights.pickup} pickup`}>
                <i style={{ "--w": `${(insights.delivery / (insights.delivery + insights.pickup)) * 100}%` }} />
              </div>
              <div className="ad-split-legend">
                <span><b className="ad-key" />Delivery <strong>{insights.delivery}</strong></span>
                <span><b className="ad-key ad-key--b" />Pickup <strong>{insights.pickup}</strong></span>
              </div>
              {insights.topAreas.length > 0 && (
                <>
                  <p className="ad-sub">Top delivery areas</p>
                  <ul className="ad-areas">
                    {insights.topAreas.map(([area, n]) => <li key={area}><span>{area}</span><b>{n}</b></li>)}
                  </ul>
                </>
              )}
            </>
          )}
        </section>

        <section className="ad-card" style={{ "--i": 10 }}>
          <div className="ad-card-head"><div><h2>Busiest days</h2><p className="ad-muted">Orders by day of the week</p></div></div>
          {live.length === 0 ? (
            <p className="ad-empty">No orders yet.</p>
          ) : (
            <div className="ad-days">
              {insights.days.map((d) => (
                <div key={d.label} className={`ad-day ${d.orders === insights.dayMax ? "is-top" : ""}`} title={`${d.label}: ${d.orders} order${d.orders === 1 ? "" : "s"}`}>
                  <b>{d.orders || ""}</b>
                  <i style={{ "--h": `${(d.orders / insights.dayMax) * 100}%` }} />
                  <span>{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="ad-grid-main">
        <section className="ad-card" style={{ "--i": 11 }}>
          <div className="ad-card-head"><div><h2>Top customers</h2><p className="ad-muted">By total spend</p></div></div>
          {insights.topCustomers.length === 0 ? (
            <p className="ad-empty">Your best customers will show here.</p>
          ) : (
            <ul className="ad-list">
              {insights.topCustomers.map((c) => (
                <li key={`${c.name}${c.phone}`}>
                  <span className="ad-initial">{c.name.trim().charAt(0).toUpperCase()}</span>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{c.orders} order{c.orders > 1 ? "s" : ""} · last {fmtDate(c.last)}</small>
                  </div>
                  {c.phone && (
                    <a className="icon-btn ad-wa" href={whatsappLink(intlPhone(c.phone), `Hello ${c.name}, thank you for shopping with Kim's Royal Bloom!`)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.name}`}>
                      <WhatsAppIcon size={16} />
                    </a>
                  )}
                  <b>{money(c.spend)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-card" style={{ "--i": 12 }}>
          <div className="ad-card-head">
            <h2>Custom requests</h2>
            <Link to="/admin/requests" className="ad-link">Open →</Link>
          </div>
          <div className="ad-req-counts">
            {reqCounts.map((s) => (
              <span key={s.id} className={`ad-rstatus ad-rstatus--${s.id}`}>{s.label} <b>{s.n}</b></span>
            ))}
          </div>
          {requests.length === 0 ? (
            <p className="ad-empty">No custom requests yet.</p>
          ) : (
            <ul className="ad-list ad-list--tight">
              {requests.slice(0, 3).map((r) => (
                <li key={r.id}>
                  {r.photos?.[0] ? <img src={r.photos[0]} alt="" className="ad-thumb" /> : <span className="ad-initial"><SparkIcon size={16} /></span>}
                  <div>
                    <strong>{r.type}{r.quantity > 1 ? ` × ${r.quantity}` : ""}</strong>
                    <small>{r.contact?.name} · {fmtDate(r.createdAt)}</small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="ad-grid-main">
        <section className="ad-card" style={{ "--i": 13 }}>
          <div className="ad-card-head"><div><h2>Live activity</h2><p className="ad-muted">Updates as it happens</p></div></div>
          {insights.feed.length === 0 ? (
            <p className="ad-empty">Activity from orders and custom requests will stream in here.</p>
          ) : (
            <ol className="ad-feed">
              {insights.feed.map((f) => (
                <li key={f.id} className={`ad-feed-item ad-feed-item--${f.kind}`}>
                  <i aria-hidden="true" />
                  <Link to={f.to}>
                    <strong>{f.title}</strong>
                    <small>{f.text} · {fmtDate(f.at)}</small>
                  </Link>
                  {f.status && <StatusBadge status={f.status} />}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="ad-card" style={{ "--i": 14 }}>
          <div className="ad-card-head"><h2>Inventory</h2></div>
          <dl className="ad-inv">
            <div><dt>Products live</dt><dd>{insights.liveProducts}</dd></div>
            <div><dt>Hidden</dt><dd>{insights.hidden.length}</dd></div>
            <div><dt>Units in stock</dt><dd>{insights.units}</dd></div>
            <div><dt>Stock value</dt><dd>{money(insights.stockValue)}</dd></div>
            <div><dt>Sold out</dt><dd className={insights.soldOut.length ? "is-crit" : ""}>{insights.soldOut.length}</dd></div>
            <div><dt>Running low</dt><dd className={insights.low.length ? "is-warn" : ""}>{insights.low.length}</dd></div>
          </dl>
        </section>
      </div>

      <section className="ad-card" style={{ "--i": 15 }}>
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
