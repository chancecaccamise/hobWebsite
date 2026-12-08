import Link from "next/link";
import { formatRate, packages, type ShootPackage } from "@/config/packages";
import styles from "./PackagesGrid.module.css";

// "Choose Your Butt-Venture": the three tiers side by side, then the add-on and
// the limited-time renovation shoot underneath.
export function PackagesGrid() {
  const tiers = packages.filter((p) => p.kind === "package");
  const extras = packages.filter((p) => p.kind !== "package");

  return (
    <div className={styles.grid}>
      <ol className={styles.tiers}>
        {tiers.map((p, i) => (
          <li key={p.slug} id={p.slug} className={styles.tier} data-badge={p.badge ? "" : undefined}>
            <PackageCard pkg={p} index={i + 1} />
          </li>
        ))}
      </ol>
      <div className={styles.extras}>
        {extras.map((p) => (
          <div key={p.slug} id={p.slug} className={styles.extra} data-kind={p.kind}>
            <PackageCard pkg={p} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PackageCard({ pkg, index }: { pkg: ShootPackage; index?: number }) {
  return (
    <article className={styles.card}>
      <header className={styles.cardHead}>
        <p className={styles.tierLabel}>
          {index && <span className={styles.index}>0{index}</span>}
          {pkg.tier}
        </p>
        {pkg.badge && <span className={styles.badge}>{pkg.badge}</span>}
      </header>
      <h3 className={styles.name}>{pkg.name}</h3>
      <p className={styles.title}>{pkg.title}</p>
      <p className={styles.description}>{pkg.description}</p>
      {pkg.includes.length > 0 && (
        <ul className={styles.includes}>
          {pkg.includes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <div className={styles.foot}>
        <ul className={styles.rates}>
          {pkg.rates.map((rate) => (
            <li key={rate.label ?? "rate"}>{formatRate(rate)}</li>
          ))}
        </ul>
        <Link href={`/book?package=${pkg.slug}`} className={styles.book}>
          {pkg.cta} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
