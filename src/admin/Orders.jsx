// src/admin/Orders.jsx — order list with status workflow and CSV export.
import React, { useState } from "react";
import { useStore, useToast } from "../context/contexts";
import { digitsOnly, downloadFile, fmtDate, money, whatsappLink } from "../lib/util";
import { DownloadIcon, SearchIcon, TrashIcon, WhatsAppIcon } from "../Components/Icons";
import { LocalDataNote, StatusBadge } from "./shared";
import { STATUSES } from "./statuses";

// Turn a local Ghana number (0XX XXX XXXX) into international format for wa.me.
const intlPhone = (phone) => {
  const d = digitsOnly(phone);
  return d.length === 10 && d.startsWith("0") ? `233${d.slice(1)}` : d;
};

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const Orders = () => {
  const { orders, updateOrder, deleteOrder } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);

  const counts = Object.fromEntries(STATUSES.map((s) => [s.id, orders.filter((o) => o.status === s.id).length]));
  const term = q.trim().toLowerCase();
  const list = orders
    .filter((o) => tab === "all" || o.status === tab)
    .filter((o) => !term || `${o.id} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(term));

  const exportCsv = () => {
    const rows = [
      ["Order", "Date", "Status", "Name", "Phone", "Method", "Area", "Address", "Items", "Total", "Note"],
      ...orders.map((o) => [
        o.id,
        fmtDate(o.createdAt),
        o.status,
        o.customer.name,
        o.customer.phone,
        o.customer.method,
        o.customer.area,
        o.customer.address,
        o.items.map((i) => `${i.qty}x ${i.name}`).join("; "),
        o.subtotal,
        o.customer.note,
      ]),
    ];
    downloadFile(`orders-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
  };

  const remove = async (o) => {
    if (!window.confirm(`Delete order ${o.id}? This can't be undone.`)) return;
    try {
      await deleteOrder(o.id);
      toast({ title: "Order deleted", text: o.id });
    } catch (err) {
      toast({ title: "Couldn't delete order", text: err.message });
    }
  };

  return (
    <div className="ad-stack">
      <LocalDataNote />

      <div className="ad-tabs">
        {[{ id: "all", label: "All" }, ...STATUSES].map((s) => (
          <button key={s.id} className={tab === s.id ? "is-on" : ""} onClick={() => setTab(s.id)}>
            {s.label}
            <b>{s.id === "all" ? orders.length : counts[s.id]}</b>
          </button>
        ))}
      </div>

      <div className="ad-toolbar">
        <label className="ad-search">
          <SearchIcon size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by order, name or phone" />
        </label>
        <button className="btn btn--ghost btn--sm ad-toolbar-end" onClick={exportCsv} disabled={!orders.length}>
          <DownloadIcon size={15} /><span>Export CSV</span>
        </button>
      </div>

      <div className="ad-card ad-card--flush">
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th className="num">Total</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <React.Fragment key={o.id}>
                  <tr className={`ad-row-click ${open === o.id ? "is-open" : ""}`} onClick={() => setOpen(open === o.id ? null : o.id)}>
                    <td><strong>{o.id}</strong><small>{fmtDate(o.createdAt)}</small></td>
                    <td><strong>{o.customer.name}</strong><small>{o.customer.phone}</small></td>
                    <td>{o.items.reduce((s, i) => s + i.qty, 0)} items</td>
                    <td className="num"><strong>{money(o.subtotal)}</strong></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="ad-status-ctl">
                        <StatusBadge status={o.status} />
                        <select
                          className="ad-status-select"
                          value={o.status}
                          onChange={(e) => updateOrder(o.id, { status: e.target.value }).catch((err) => toast({ title: "Couldn't update status", text: err.message }))}
                          aria-label={`Status for ${o.id}`}
                        >
                          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </div>
                    </td>
                    <td className="ad-actions" onClick={(e) => e.stopPropagation()}>
                      <a
                        className="icon-btn icon-btn--wa"
                        href={whatsappLink(intlPhone(o.customer.phone), `Hello ${o.customer.name}, this is Kim's Royal Bloom about your order ${o.id}.`)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Message ${o.customer.name} on WhatsApp`}
                      >
                        <WhatsAppIcon size={16} />
                      </a>
                      <button className="icon-btn icon-btn--danger" onClick={() => remove(o)} aria-label={`Delete ${o.id}`}>
                        <TrashIcon size={16} />
                      </button>
                    </td>
                  </tr>
                  {open === o.id && (
                    <tr className="ad-detail">
                      <td colSpan="6">
                        <div className="ad-detail-grid">
                          <div>
                            <h3>Items</h3>
                            <ul className="ad-list ad-list--tight">
                              {o.items.map((i) => (
                                <li key={i.id}><span>{i.qty} × {i.name}</span><b>{money(i.qty * i.price)}</b></li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Delivery</h3>
                            <p>{o.customer.method === "pickup" ? "Pickup" : "Delivery"}</p>
                            {o.customer.area && <p>{o.customer.area}</p>}
                            {o.customer.address && <p>{o.customer.address}</p>}
                            {o.customer.note && (<><h3>Note</h3><p>{o.customer.note}</p></>)}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {list.length === 0 && (
                <tr><td colSpan="6" className="ad-empty">{orders.length ? "No orders match." : "No orders yet."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Orders;
