// src/pages/Contact.jsx — messages go straight to WhatsApp.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/contexts";
import { whatsappLink } from "../lib/util";
import { ArrowIcon, WhatsAppIcon } from "../Components/Icons";

const topics = ["Sizing", "Custom piece", "An existing order", "Something else"];

const Contact = () => {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: "", topic: topics[0], message: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const text = `Hello Kim's Royal Bloom! My name is ${form.name.trim()}.\nTopic: ${form.topic}\n\n${form.message.trim()}`;
    const url = whatsappLink(settings.whatsapp, text);
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    else window.location.href = url;
  };

  return (
    <div className="wrap page-pad contact">
      <div className="contact-intro">
        <p className="eyebrow load-in">Contact</p>
        <h1 className="h1 h1--page">
          <span className="line-mask"><span>Let's <em>talk</em></span></span>
        </h1>
        <p className="muted load-in" style={{ "--d": "300ms" }}>
          Questions about sizing, custom pieces or styling? Send us a message —
          it opens straight in WhatsApp so you get a quick, personal reply.
        </p>
        <ul className="contact-list load-in" style={{ "--d": "420ms" }}>
          <li>
            <a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noreferrer">
              <span>WhatsApp</span><ArrowIcon size={16} />
            </a>
          </li>
          <li><Link to="/custom"><span>Custom order request</span><ArrowIcon size={16} /></Link></li>
          <li><span>Instagram</span></li>
          <li><span>TikTok</span></li>
        </ul>
      </div>

      <form className="contact-card" onSubmit={submit} data-reveal style={{ "--d": "150ms" }}>
        <label className="field">
          <span className="field-label">Your name</span>
          <input required maxLength={80} value={form.name} onChange={set("name")} autoComplete="name" />
        </label>
        <div className="field">
          <span className="field-label">What's it about?</span>
          <div className="chip-row">
            {topics.map((t) => (
              <button
                type="button"
                key={t}
                className={`chip ${form.topic === t ? "chip--on" : ""}`}
                onClick={() => setForm((f) => ({ ...f, topic: t }))}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span className="field-label">Message</span>
          <textarea required rows="5" maxLength={1000} value={form.message} onChange={set("message")} />
        </label>
        <button type="submit" className="btn btn--wa btn--full">
          <WhatsAppIcon size={17} />
          <span>Send on WhatsApp</span>
        </button>
      </form>
    </div>
  );
};

export default Contact;
