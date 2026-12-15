import styles from "./Attribution.module.css";

/** Who said it, under a quote. Takes its colour from the section it's in. */
export function Attribution({ name = "Madame Kiki Dy" }: { name?: string }) {
  return <p className={styles.attribution}>&mdash; {name}</p>;
}
