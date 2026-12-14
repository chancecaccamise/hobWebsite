import Link from "next/link";
import { formatRate, packageHref, packages, type ShootPackage } from "@/config/packages";
import styles from "./PackagesGrid.module.css";

// "Choose Your Ass-Venture": the tiers side by side, then anything arranged
// personally underneath.
export function PackagesGrid() {
  const tiers = packages.filter((p) => p.bookOnline);
  const extras = packages.filter((p) => !p.bookOnline);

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
          <div key={p.slug} id={p.slug} className={styles.extra} data-topic={p.contactTopic}>
            <PackageCard pkg={p} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PackageCard({ pkg, index }: { pkg: ShootPackage; index?: number }) {
  const listed = pkg.addOns ?? pkg.includes;
  return (
    <article className={styles.card}>
      {(pkg.tier || pkg.badge) && (
        <header className={styles.cardHead}>
          <p className={styles.tierLabel}>
            {index && <span className={styles.index}>0{index}</span>}
            {pkg.tier}
          </p>
          {pkg.badge && <span className={styles.badge}>{pkg.badge}</span>}
        </header>
      )}
      <h3 className={styles.name}>{pkg.name}</h3>
      {pkg.description && <p className={styles.description}>{pkg.description}</p>}
      {listed.length > 0 && (
        <ul className={styles.includes}>
          {listed.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <div className={styles.foot}>
        <p className={styles.rate}>{formatRate(pkg)}</p>
        <Link href={packageHref(pkg)} className={styles.book}>
          {pkg.cta} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
