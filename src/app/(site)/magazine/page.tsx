import type { Metadata } from "next";
import Image from "next/image";
import logo from "@/assets/magazine/butts-logo-light.png";
import { BrainBrothelEssay } from "@/components/site/BrainBrothelEssay";
import { ButtonLink } from "@/components/site/ButtonLink";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { PageHero } from "@/components/site/PageHero";
import { Photo } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import { siteConfig } from "@/config/site";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/magazine" },
  title: "Butts Magazine",
  description:
    "Butts Magazine: a repository for extraneous history. Uncensored, unbridled stories of Savannah and the world at large.",
};

export default async function MagazinePage() {
  const photos = await getSitePhotos();
  const [artifact] = photos.all("magazine-artifact");

  return (
    <>
      <PageHero
        photo="magazine-banner"
        title={
          <Image
            src={logo}
            alt="Butts Magazine"
            sizes="(min-width: 64rem) 18rem, 13rem"
            preload
            className={styles.magazineLogo}
          />
        }
        accent="A Repository for Extraneous History"
        tone="navy"
      >
        <p>
          {!siteConfig.substack && <>Coming soon&hellip; </>}
          What&rsquo;s a Brain Brothel? We&rsquo;re figuring it out too &ndash; and you can follow
          along.
        </p>
        {siteConfig.substack && (
          <ButtonLink
            href={siteConfig.substack}
            target="_blank"
            rel="noopener noreferrer"
            tone="light"
            className={styles.heroButton}
          >
            Read on Substack
          </ButtonLink>
        )}
      </PageHero>

      <section className={styles.section} aria-labelledby="statement-heading">
        <div className={`${styles.container} ${styles.statement}`}>
          <SectionHeading id="statement-heading" accent="of Interest">
            Statement
          </SectionHeading>
          <div className={styles.prose}>
            <p>
              Butts Magazine is, ostensibly, a literary and historical archive for the underrated
              and undernoted assholes of international history. Butts publishes reports, profiles,
              essays, and role-playing dispatches covering the hidden and alternative figures of
              time.
            </p>
            <p>
              In some cases, we may be interested in skeptical glances and satirical fictions about
              events better known, so long as these accounts reveal rather crude or frenzied
              information about their respective subjects.
            </p>
            <p>
              Have you a drop that <em>Epic of Gilgamesh</em> was used as a creative spark for a
              pornographic drama at the baths of Caracalla? We doubt it, but with a few sources
              this might make a piece well suited for Butts Magazine.
            </p>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="covers-heading">
        <div className={styles.container}>
          <SectionHeading id="covers-heading" accent="by its cover.">
            Judge a Butt
          </SectionHeading>
          <ul className={styles.covers}>
            {photos.all("magazine-covers").map((cover) => (
              <li key={cover.id}>
                <Photo
                  src={cover.src}
                  label={cover.alt}
                  focus={cover.focus}
                  ratio="408 / 530"
                  sizes="(min-width: 48rem) 22rem, 85vw"
                  className={styles.cover}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.section}>
        <div className={`${styles.container} ${styles.split}`}>
          <BrainBrothelEssay />

          <aside className={styles.aside}>
            <Photo
              label="An artifact from the Butts archive"
              src={artifact?.src}
              alt={artifact?.alt}
              focus={artifact?.focus}
              tone="oxblood"
              ratio="4 / 5"
            />
          </aside>
        </div>
      </section>

      {/* History tours signup, led by the marching women from the cover. */}
      <section className={styles.tours} aria-labelledby="tours-heading">
        <div className={`${styles.container} ${styles.toursGrid}`}>
          <div className={styles.toursText}>
            <h2 id="tours-heading" className={styles.toursTitle}>
              Be the first to know <em>about our history tours.</em>
            </h2>
            <NewsletterForm tone="dark" look="pill" button="Sign me up" />
          </div>
          <Image
            src={photos.one("magazine-march").src}
            alt=""
            sizes="(min-width: 56rem) 34rem, 100vw"
            className={styles.toursMarch}
          />
        </div>
      </section>
    </>
  );
}
