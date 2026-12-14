import Link from "next/link";
import { fullRules, legalNotice } from "@/config/house-rules";
import { packageHref, packages } from "@/config/packages";
import { site, siteConfig } from "@/config/site";
import { NewsletterForm } from "./NewsletterForm";
import { Wordmark } from "./Wordmark";
import styles from "./SiteFooter.module.css";

// Links with an empty address are left out.
const follow = [
  { label: "Instagram", href: siteConfig.social.instagram },
  { label: "TikTok", href: siteConfig.social.tiktok },
  { label: "Facebook", href: siteConfig.social.facebook },
  { label: "Substack", href: siteConfig.substack },
].filter((link) => link.href);

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Wordmark variant="stacked" tone="light" width={210} className={styles.wordmark} />
          <p className={styles.tagline}>
            {site.tagline}
            <br />
            {site.location}
          </p>
          <ul className={styles.follow} aria-label="Follow us">
            {follow.map((link) => (
              <li key={link.label}>
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Explore" className={styles.column}>
          <h2 className={styles.columnTitle}>Explore</h2>
          <ul>
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Book" className={styles.column}>
          <h2 className={styles.columnTitle}>Book</h2>
          <ul>
            {packages.map((p) => (
              <li key={p.slug}>
                <Link href={packageHref(p)}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.letter}>
          <h2 className={styles.columnTitle}>The Butts letter</h2>
          <p className={styles.letterText}>
            Openings, history tours and whatever else we dig up. Never more than you can handle.
          </p>
          <NewsletterForm look="pill" />
        </div>
      </div>

      <div className={styles.base}>
        <details className={styles.rules}>
          <summary>Before You Inquire: House Rules &amp; Insurance</summary>
          <dl className={styles.ruleList}>
            {fullRules.map((rule) => (
              <div key={rule.title}>
                <dt>{rule.title}</dt>
                <dd>
                  {rule.text}
                  {rule.note && <em> ({rule.note})</em>}
                </dd>
              </div>
            ))}
          </dl>
        </details>

        <div className={styles.bottom}>
          <p>{legalNotice(site.copyrightYear)}</p>
          <p className={styles.bottomLinks}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/cancellations">Cancellations</Link>
            {/* Plain link so the admin area isn't prefetched for every visitor. Signed-out visitors land on the login page. */}
            <a href="/admin">Admin</a>
            <a href="#main">Back to top ↑</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
