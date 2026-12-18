// src/admin/shared.jsx — bits shared by admin screens.
import React from "react";
import { STATUSES } from "./statuses";
import { isDemo } from "../lib/backend";


const statusGlyph = { pending: "◷", confirmed: "●", delivered: "✓", cancelled: "✕" };

export const StatusBadge = ({ status }) => (
  <span className={`ad-status ad-status--${status}`}>
    <i aria-hidden="true">{statusGlyph[status]}</i>
    {STATUSES.find((s) => s.id === status)?.label || status}
  </span>
);

export const LocalDataNote = () =>
  isDemo ? (
    <div className="ad-note">
      <strong>Demo mode — saved in this browser.</strong> Products, orders and settings live on this
      device only until the store is connected to Firebase (see SETUP.md). After that, everything
      syncs across devices and customers' orders appear here automatically.
    </div>
  ) : null;
