// src/admin/Requests.jsx — custom order requests from customers.
import React, { useState } from "react";
import { useStore, useToast } from "../context/contexts";
import { digitsOnly, fmtDate, whatsappLink } from "../lib/util";
import { SearchIcon, TrashIcon, WhatsAppIcon } from "../Components/Icons";
import { LocalDataNote } from "./shared";
import { REQUEST_STATUSES } from "./statuses";


const intlPhone = (phone) => {
  const d = digitsOnly(phone);
  return d.length === 10 && d.startsWith("0") ? `233${d.slice(1)}` : d;
};

const RequestCard = ({ r }) => {
  const { updateRequest, deleteRequest } = useStore();
  const toast = useToast();
  const [open, setOpen] = useState(r.status === "new");
  const [note, setNote] = useState(r.adminNote || "");
  const [zoom, setZoom] = useState(null);

  const setStatus = (status) =>
    updateRequest(r.id, { status }).catch((e) => toast({ title: "Couldn't update", text: e.message }));

  const saveNote = async () => {
    try {
      await updateRequest(r.id, { adminNote: note.trim() });
      toast({ title: "Note saved", text: "The customer sees it in their account." });
    } catch (e) {
      toast({ title: "Couldn't save note", text: e.message });
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete request ${r.id}? This can't be undone.`)) return;
    try {
      await deleteRequest(r.id);
      toast({ title: "Request deleted", text: r.id });
    } catch (e) {
      toast({ title: "Couldn't delete", text: e.message });
    }
  };

  return (
    <article className={`ad-card ad-req ${open ? "is-open" : ""}`}>
      <button className="ad-req-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {r.photos?.[0] ? <img src={r.photos[0]} alt="" className="ad-thumb" /> : <span className="ad-thumb" />}
        <div className="ad-req-title">
          <strong>{r.type}{r.quantity > 1 ? ` × ${r.quantity}` : ""} — {r.contact?.name}</strong>
          <small>{r.id} · {fmtDate(r.createdAt)}{r.neededBy ? ` · needed by ${r.neededBy}` : ""}</small>
        </div>
        <span className={`ad-rstatus ad-rstatus--${r.status}`}>
          {REQUEST_STATUSES.find((s) => s.id === r.status)?.label || r.status}
        </span>
      </button>

      {open && (
        <div className="ad-req-body">
          <div className="ad-req-grid">
            <dl className="ad-req-facts">
              {r.occasion && (<><dt>Occasion</dt><dd>{r.occasion}</dd></>)}
              {r.size && (<><dt>Size</dt><dd>{r.size}</dd></>)}
              {r.colours?.length > 0 && (<><dt>Colours</dt><dd>{r.colours.join(", ")}</dd></>)}
              {r.budget && (<><dt>Budget</dt><dd>{r.budget}</dd></>)}
              <dt>Phone</dt><dd>{r.contact?.phone}</dd>
              {r.contact?.email && (<><dt>Email</dt><dd>{r.contact.email}</dd></>)}
              <dt>Account</dt><dd>{r.userId ? "Signed-in customer" : "Guest"}</dd>
            </dl>
            <div>
              <p className="ad-req-details">{r.details}</p>
              {r.photos?.length > 0 && (
                <div className="ad-req-photos">
                  {r.photos.map((src, i) => (
                    <button key={i} onClick={() => setZoom(src)} aria-label={`View photo ${i + 1}`}>
                      <img src={src} alt={`Inspiration ${i + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="ad-req-actions">
            <label className="ad-field">
              <span>Status</span>
              <select className="ad-input" value={r.status} onChange={(e) => setStatus(e.target.value)}>
                {REQUEST_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <label className="ad-field ad-req-note">
              <span>Note to customer (shown in their account)</span>
              <div className="ad-req-note-row">
                <input className="ad-input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Quote sent: ₵180, ready in 5 days" />
                <button className="btn btn--sm" onClick={saveNote}><span>Save</span></button>
              </div>
            </label>
            <div className="ad-req-btns">
              <a
                className="btn btn--ghost btn--sm"
                href={whatsappLink(intlPhone(r.contact?.phone), `Hello ${r.contact?.name}, this is Kim's Royal Bloom about your custom request ${r.id}.`)}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon size={15} /><span>Message customer</span>
              </a>
              <button className="btn btn--danger btn--sm" onClick={remove}><TrashIcon size={15} /><span>Delete</span></button>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="ad-zoom" onClick={() => setZoom(null)} role="dialog" aria-label="Photo">
          <img src={zoom} alt="Inspiration" />
        </div>
      )}
    </article>
  );
};

const Requests = () => {
  const { requests } = useStore();
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");

  const counts = Object.fromEntries(REQUEST_STATUSES.map((s) => [s.id, requests.filter((r) => r.status === s.id).length]));
  const term = q.trim().toLowerCase();
  const list = requests
    .filter((r) => tab === "all" || r.status === tab)
    .filter((r) => !term || `${r.id} ${r.contact?.name} ${r.contact?.phone} ${r.type} ${r.details}`.toLowerCase().includes(term));

  return (
    <div className="ad-stack">
      <LocalDataNote />
      <div className="ad-tabs">
        {[{ id: "all", label: "All" }, ...REQUEST_STATUSES].map((s) => (
          <button key={s.id} className={tab === s.id ? "is-on" : ""} onClick={() => setTab(s.id)}>
            {s.label}
            <b>{s.id === "all" ? requests.length : counts[s.id]}</b>
          </button>
        ))}
      </div>
      <div className="ad-toolbar">
        <label className="ad-search">
          <SearchIcon size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, phone, request or idea" />
        </label>
      </div>
      {list.length === 0 ? (
        <div className="ad-card"><p className="ad-empty">{requests.length ? "No requests match." : "No custom requests yet. They'll appear here when customers use the Custom order page."}</p></div>
      ) : (
        <div className="ad-req-list">
          {list.map((r) => <RequestCard key={r.id} r={r} />)}
        </div>
      )}
    </div>
  );
};

export default Requests;
