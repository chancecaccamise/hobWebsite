import Link from "next/link";
import { packages } from "@/config/packages";
import { site, siteConfig } from "@/config/site";
import { SocialLinks } from "@/components/SocialLinks";
import { NewsletterForm } from "./NewsletterForm";
import { Wordmark } from "./Wordmark";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Wordmark variant="stacked" tone="light" width={300} className={styles.wordmark} />
          <p className={styles.tagline}>{site.tagline}</p>
        </div>

        <div className={styles.columns}>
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
                  <Link href={`/book?package=${p.slug}`}>{p.name}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={`${styles.column} ${styles.letter}`}>
            <h2 className={styles.columnTitle}>The Butts letter</h2>
            <p className={styles.letterText}>
              Openings, history tours and whatever else we dig up. Never more than you can handle.
            </p>
            <NewsletterForm />
            <SocialLinks />
          </div>
        </div>
      </div>

      <div className={styles.bottom}>
        <span>
          © {site.copyrightYear} {siteConfig.name}
        </span>
        <span>{site.location}</span>
        <span className={styles.bottomLinks}>
          {/* Plain link so the admin area isn't prefetched for every visitor. Signed-out visitors land on the login page. */}
          <a href="/admin">Admin</a>
          <a href="#main">Back to top ↑</a>
        </span>
      </div>
    </footer>
  );
}
