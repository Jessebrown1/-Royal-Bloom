// src/Components/ThemeToggle.jsx
import React from "react";
import { useTheme } from "../context/contexts";
import { MoonIcon, SunIcon } from "./Icons";

const ThemeToggle = ({ className = "icon-btn", withLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      className={`${className} theme-toggle ${dark ? "is-dark" : ""}`}
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <span className="theme-icons">
        <SunIcon />
        <MoonIcon />
      </span>
      {withLabel && <span>{dark ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
};

export default ThemeToggle;
