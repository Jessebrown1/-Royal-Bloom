// src/pages/OrderSent.jsx — confirmation after the order is handed to WhatsApp.
import React from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../context/contexts";
import { buildOrderMessage, money, whatsappLink } from "../lib/util";
import { CheckIcon, WhatsAppIcon } from "../Components/Icons";
import NotFound from "./NotFound";

const OrderSent = () => {
  const { id } = useParams();
  const { orders, settings } = useStore();
  const order = orders.find((o) => o.id === id);
  if (!order) return <NotFound />;

  const url = whatsappLink(settings.whatsapp, buildOrderMessage(order));

  return (
    <div className="wrap page-pad order-sent">
      <div className="order-card" data-reveal>
        <span className="order-check"><CheckIcon size={28} /></span>
        <p className="eyebrow">Order {order.id}</p>
        <h1 className="h1 h1--page">Almost <em>there</em></h1>
        <p className="muted">
          Your order has been written into WhatsApp. Press <strong>send</strong> in
          the chat and we'll confirm availability, delivery and payment with you.
        </p>

        <ul className="summary-items">
          {order.items.map((i) => (
            <li key={i.id}>
              <span className="qty-tag">{i.qty}×</span>
              <span className="summary-name">{i.name}</span>
              <span>{money(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="sum-row sum-row--total"><span>Total</span><span>{money(order.subtotal)}</span></div>

        <div className="order-actions">
          <a href={url} target="_blank" rel="noreferrer" className="btn btn--wa">
            <WhatsAppIcon size={17} />
            <span>Open WhatsApp again</span>
          </a>
          <Link to="/shop" className="btn btn--ghost"><span>Continue shopping</span></Link>
        </div>
      </div>
    </div>
  );
};

export default OrderSent;
