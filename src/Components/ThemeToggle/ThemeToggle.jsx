import React, { useEffect, useState } from "react";
import { getTheme, onThemeChange, toggleTheme } from "../../theme";

export const ThemeToggle = () => {
  const [theme, setTheme] = useState(getTheme);
  useEffect(() => onThemeChange(setTheme), []);
  return (
    <button className="theme-toggle" type="button" aria-label="Dark mode" aria-pressed={theme === "dark"} onClick={toggleTheme}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <mask id="moon-cut"><rect width="24" height="24" fill="#fff" /><circle className="theme-cut" cx="17" cy="7.5" r="6.5" fill="#000" /></mask>
        <circle className="theme-disc" cx="12" cy="12" r="5" fill="currentColor" mask="url(#moon-cut)" />
        <g className="theme-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7" /></g>
      </svg>
    </button>
  );
};
