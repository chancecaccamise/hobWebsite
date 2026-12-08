import type { Metadata } from "next";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { PageHero } from "@/components/site/PageHero";
import { Photo } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  title: "Butts Magazine",
  description:
    "Butts Magazine: a repository for extraneous history. Uncensored, unbridled stories of Savannah and the world at large.",
};

// Marks a fact still to come ("TK" in the draft) so it's easy to spot.
const TK = () => <span className={styles.tk}>TK</span>;

export default function MagazinePage() {
  return (
    <>
      <PageHero
        eyebrow="Coming soon…"
        title="Butts Magazine"
        accent="A Repository for Extraneous History"
        tone="navy"
      >
        <p>What&rsquo;s a Brain Brothel? We&rsquo;re figuring it out too &ndash; and you can follow along.</p>
      </PageHero>

      <section className={styles.section}>
        <div className={`${styles.container} ${styles.split}`}>
          <div className={styles.prose}>
            <p>
              We&rsquo;re not a brothel, but our unique art and antique-filled sets draw from the
              design and luxury of infamous Parisian and Shanghainese brothels such as Le Chabanais
              and <TK />. Savannah also had her share of brothels, opium dens, underbellies, and{" "}
              <TK />. We&rsquo;ve been working hard to furnish the kinds of histories that are
              often flattened in state and donor-funded museums.
            </p>
            <p>
              We&rsquo;ve already uncovered stories, societies, and schemes of survival that may
              change your idea of how Savannah was one hundred years ago.
            </p>
            <blockquote className={styles.pullQuote}>
              Though our branding may be crass, our curation is anything butt.
            </blockquote>
            <p>
              As you abandon your inhibitions and bare yourself for your creative project, our
              exhibits invite you to disrobe your preconceptions and don your curiosity.
            </p>
            <p>
              Discover yourself and Savannah history as both deserve &ndash; uncensored,
              unbridled, and unflattened to fit into the narratives that have long-stifled a
              full-frontal of Savannah and the world at large.
            </p>
          </div>

          <aside className={styles.aside}>
            <Photo label="An artifact from the Butts archive" tone="oxblood" ratio="4 / 5" />
          </aside>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="tours-heading">
        <div className={`${styles.container} ${styles.narrow}`}>
          <SectionHeading id="tours-heading" eyebrow="History tours" accent="about our history tours.">
            Be the first to know
          </SectionHeading>
          <div style={{ marginTop: "2.5rem" }}>
            <NewsletterForm tone="dark" button="Sign me up" />
          </div>
        </div>
      </section>
    </>
  );
}
