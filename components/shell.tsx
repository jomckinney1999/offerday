"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark, Wordmark } from "./brand";
import { MORPHY_URL } from "@/lib/site";

const NAV = [
  { href: "/", label: "Home", icon: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5" },
  { href: "/jobs", label: "Jobs", icon: "M4 8h16v11H4zM9 8V5.5h6V8M4 13h16" },
  { href: "/resume", label: "Resume", icon: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" },
];

function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    const set = document.documentElement.dataset.theme;
    setDark(set ? set === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try { localStorage.setItem("offerday.theme", next ? "dark" : "light"); } catch { /* fine */ }
  };
  return (
    <button className="icon-btn" onClick={flip} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title="Theme">
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}

export function Header() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand" aria-label="Offerday home">
          <Mark />
          <Wordmark />
        </Link>
        <nav className="topnav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={on(n.href) ? "is-on" : ""} aria-current={on(n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </header>
      {/* Phones: the same three places as a tab bar at the bottom, where thumbs are. */}
      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={on(n.href) ? "is-on" : ""} aria-current={on(n.href) ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d={n.icon} /></svg>
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-brand">
        <Mark size={26} />
        <Wordmark />
      </div>
      <p>Free career tools: no account, no paid plan, and everything you enter stays in your browser.</p>
      {MORPHY_URL && (
        <p className="muted">
          Need a file in another format? <a href={MORPHY_URL}>Morphy</a> converts it free, on your device.
        </p>
      )}
    </footer>
  );
}
