"use client";

import { useEffect, useRef, useState } from "react";
import { ORGANIZERS } from "@/content/event.ts";
import { Logo } from "./Logo.tsx";

const LINKS = [
  { href: "#overview", label: "Overview" },
  { href: "#dates", label: "Dates" },
  { href: "#rules", label: "Rules" },
  { href: "#questions", label: "Questions" },
  { href: "#contact", label: "Contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="site-header" data-open={open}>
      <a className="brand" href="#top" onClick={() => setOpen(false)}>
        <Logo organizer={ORGANIZERS.chantilly} size={52} decorative />
        <span>Chantilly High School</span>
      </a>
      <button ref={button} className="menu-button" type="button" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-menu" className="site-menu" aria-label="Main">
        <ul>
          {LINKS.map((link) => (
            <li key={link.href}><a href={link.href} onClick={() => setOpen(false)}>{link.label}</a></li>
          ))}
        </ul>
        <a className="button button-small" href="#registration" onClick={() => setOpen(false)}>Registration</a>
      </nav>
    </header>
  );
}
