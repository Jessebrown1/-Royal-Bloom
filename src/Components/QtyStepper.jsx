// src/Components/QtyStepper.jsx
import React from "react";
import { MinusIcon, PlusIcon } from "./Icons";

const QtyStepper = ({ value, onChange, min = 1, max = 99, disabled, small }) => (
  <div className={`qty ${small ? "qty--sm" : ""}`}>
    <button
      onClick={() => onChange(value - 1)}
      disabled={disabled || value <= min}
      aria-label="Decrease quantity"
    >
      <MinusIcon size={14} />
    </button>
    <span aria-live="polite">{value}</span>
    <button
      onClick={() => onChange(value + 1)}
      disabled={disabled || value >= max}
      aria-label="Increase quantity"
    >
      <PlusIcon size={14} />
    </button>
  </div>
);

export default QtyStepper;
