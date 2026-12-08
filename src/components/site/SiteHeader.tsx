"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { site } from "@/config/site";
import { SocialLinks } from "@/components/SocialLinks";
import { Wordmark } from "./Wordmark";
import styles from "./SiteHeader.module.css";

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const getScrolled = () => window.scrollY > 40;
const getServerScrolled = () => false;

// Every page opens on a dark hero, so the header starts transparent with cream
// ink and turns solid once the visitor scrolls.
export function SiteHeader() {
  const scrolled = useSyncExternalStore(subscribeToScroll, getScrolled, getServerScrolled);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);
  const solid = scrolled && !menuOpen;

  return (
    <>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <header className={styles.header} data-solid={solid || undefined} data-open={menuOpen || undefined}>
        <div className={styles.inner}>
          <Link href="/" className={styles.logo} onClick={close}>
            <Wordmark variant="line" tone={solid ? "dark" : "light"} width={220} preload />
          </Link>

          <nav className={styles.nav} aria-label="Main">
            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className={styles.burger} aria-hidden="true" />
              {menuOpen ? "Close" : "Menu"}
            </button>
            <ul className={styles.links}>
              {site.nav.slice(1).map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={styles.link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.actions}>
            <Link href={site.bookCta.href} className={styles.cta} onClick={close}>
              {site.bookCta.label}
            </Link>
          </div>
        </div>
      </header>

      <div id="site-menu" className={styles.menu} hidden={!menuOpen}>
        <ol className={styles.menuList}>
          {[...site.nav, site.bookCta].map((item, i) => (
            <li key={item.href}>
              <Link href={item.href} className={styles.menuLink} onClick={close}>
                <span className={styles.menuIndex}>{String(i + 1).padStart(2, "0")}</span>
                {item.label}
              </Link>
            </li>
          ))}
        </ol>
        <div className={styles.menuFoot}>
          <Wordmark variant="heart" tone="light" width={28} alt="" />
          <p>
            {site.tagline}
            <br />
            {site.location}
          </p>
          <SocialLinks />
        </div>
      </div>
    </>
  );
}
