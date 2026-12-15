import styles from "@/app/(site)/inner.module.css";
import { Attribution } from "./Attribution";

/**
 * What a Brain Brothel is, on the home page and the magazine page. All of it is
 * one quote, so the marks open on the first paragraph and close on the last.
 */
export function BrainBrothelEssay() {
  return (
    <div>
      <blockquote className={styles.prose}>
        <p>
          &ldquo;We&rsquo;re not a brothel but our unique art and antique-filled sets draw from the design
          and luxury of infamous Parisian and Shanghainese brothels such as Le Chabanais and La Fleur
          Blanche. Savannah also had her share of brothels, opium dens, underbellies, and undoings.
        </p>
        <p>
          We&rsquo;ve already uncovered stories, societies, and schemes of survival that may change
          your idea of how Savannah was one hundred years ago.
        </p>
        <p className={styles.pullQuote}>
          Though our branding may be crass, our curation is anything butt.
        </p>
        <p>
          As you abandon your inhibitions and bare yourself for your creative project, our exhibits
          invite you to disrobe your preconceptions and don your curiosity.
        </p>
        <p>
          Discover yourself and Savannah history as both deserve &ndash; uncensored, unbridled, and
          unflattened to fit into the narratives that have long-stifled a full-frontal of Savannah and
          the world at large.&rdquo;
        </p>
      </blockquote>
      <div className={styles.proseBy}>
        <Attribution />
      </div>
    </div>
  );
}
