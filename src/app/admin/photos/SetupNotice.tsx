import styles from "../admin.module.css";

/** Shown until the photos' database table exists. */
export function SetupNotice() {
  return (
    <div className={styles.card}>
      <p className={styles.empty}>
        Changing photos isn&apos;t set up yet. In Supabase, open the SQL Editor, run{" "}
        <strong>supabase/migrations/20261217000000_site_photos.sql</strong> and reload this page.
      </p>
    </div>
  );
}
