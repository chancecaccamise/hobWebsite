import type { Metadata } from "next";
import { Suspense } from "react";
import { FormCard } from "@/components/site/FormCard";
import { IdeaForm, IdeaFormFromUrl } from "@/components/site/IdeaForm";
import { PageHero } from "@/components/site/PageHero";
import { Photo } from "@/components/site/Photo";
import { site, siteConfig, type SocialNetwork } from "@/config/site";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Tell Us Your Idea",
  description:
    "Photographer with a wild idea? Brand looking for a set? Tell the House of Butts what you're dreaming up.",
};

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
};

/** "https://www.instagram.com/hausofbutts/" -> "@hausofbutts" */
function handle(url: string) {
  const last = url.split("/").filter(Boolean).pop() ?? url;
  return last.startsWith("@") ? last : `@${last}`;
}

export default async function ContactPage() {
  const photos = await getSitePhotos();
  const kiki = photos.one("contact-kiki");
  const wesley = photos.one("contact-wesley");
  const socials = (Object.keys(siteConfig.social) as SocialNetwork[]).filter(
    (n) => siteConfig.social[n],
  );

  return (
    <>
      <PageHero photo="contact-banner" title="Photographer with" accent="a wild idea?" tone="oxblood" overlap>
        <p>
          Our live-in models have flexible schedules, limbs, and morals. Brands, boudoir clients and the
          merely curious are welcome too.
        </p>
      </PageHero>

      <section className={styles.formSection}>
        <div className={`${styles.container} ${styles.formLayout}`}>
          <div className={styles.formMain}>
            <FormCard
              title="Pull up a chair,"
              accent="tell us everything."
              intro="Concepts, collaborations, brand shoots, elopements or a question about the house. The stranger the idea, the better."
            >
              {/* Elopement links preselect who's asking, only known at request time. */}
              <Suspense fallback={<IdeaForm />}>
                <IdeaFormFromUrl />
              </Suspense>
            </FormCard>
          </div>

          <aside className={styles.formAside}>
            <div>
              <p className={styles.asideLabel}>Meet the residents</p>
              <div className={styles.polaroids}>
                <Photo
                  label="Madame Kiki Dy"
                  src={kiki.src}
                  alt={kiki.alt}
                  focus={kiki.focus}
                  ratio="4 / 5"
                  caption="Madame Kiki Dy"
                  sizes="(min-width: 64rem) 14vw, 45vw"
                  className={styles.polaroid}
                />
                <Photo
                  label="Wesley"
                  src={wesley.src}
                  alt={wesley.alt}
                  focus={wesley.focus}
                  ratio="4 / 5"
                  caption="Wesley"
                  sizes="(min-width: 64rem) 14vw, 45vw"
                  className={styles.polaroid}
                />
              </div>
            </div>

            <div className={styles.panel}>
              <p className={styles.asideLabel}>What happens next</p>
              <ol className={styles.steps}>
                <li>
                  <span>
                    <strong>We read every note</strong>
                    Your message comes straight to the house.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>We reply personally</strong>
                    Expect an email from us to talk the idea through.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>We make mischief</strong>
                    Pick the rooms, find a date, and get it on the calendar.
                  </span>
                </li>
              </ol>
            </div>

            <dl className={styles.details}>
              <div className={styles.detail}>
                <dt>Find us</dt>
                <dd>{site.location}</dd>
              </div>
              {socials.map((network) => (
                <div key={network} className={styles.detail}>
                  <dt>{SOCIAL_LABELS[network]}</dt>
                  <dd>
                    <a href={siteConfig.social[network]} target="_blank" rel="noopener noreferrer">
                      {handle(siteConfig.social[network])}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>
    </>
  );
}
