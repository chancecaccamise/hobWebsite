import styles from "../admin.module.css";

/** Shown until the shop's database tables exist. */
export function SetupNotice() {
  return (
    <div className={styles.card}>
      <p className={styles.empty}>
        The shop&apos;s database isn&apos;t set up yet. In Supabase, open the SQL Editor, run{" "}
        <strong>supabase/migrations/20261214000000_shop.sql</strong> and reload this page.
      </p>
    </div>
  );
}
