import React, { useEffect, useState } from "react";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle";

const links = [["Projects", "projects"], ["Experience", "experience"], ["Blog", "blog"], ["About", "aboutme"], ["Contact", "contact"]];

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const watcher = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) setCurrent(entry.target.id); }), { rootMargin: "-50% 0px -50% 0px" });
    ["landing", ...links.map(([, id]) => id)].forEach(id => { const el = document.getElementById(id); if (el) watcher.observe(el); });
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const close = event => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header className="site-header">
      <a className="site-logo" href="#landing" aria-label="Arjit Agarwal, home" onClick={() => setOpen(false)}>
        <svg viewBox="622 386 190 208" aria-hidden="true"><path d="M760.832 545.36H673.28L657.152 590H629.504L702.08 390.416H732.32L804.608 590H776.96L760.832 545.36ZM753.344 524.048L717.056 422.672L680.768 524.048H753.344Z" fill="currentColor" stroke="currentColor" strokeWidth="5" /></svg>
      </a>
      <button className="nav-toggle" type="button" aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      <nav id="site-navigation" className={`site-nav${open ? " is-open" : ""}`} aria-label="Main navigation">
        {links.map(([label, id]) => <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined} onClick={() => setOpen(false)}>{label}</a>)}
      </nav>
      <ThemeToggle />
    </header>
  );
};
