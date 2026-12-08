import type { Metadata } from "next";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/site/ButtonLink";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { PageHero } from "@/components/site/PageHero";
import { Photo, type PhotoTone } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  title: "Choose Your Butt-Venture",
  description:
    "Book the Opium Bedroom, add a second room, or take the whole house and the Shipwrecked Tiki Bar & Garden.",
};

// Only facts from the brief so far; add room details as they're written.
const spaces: { name: string; note: string; tone: PhotoTone }[] = [
  {
    name: "The Opium Bedroom",
    note: "One room, one legendary bed. The only opium bed in the US available to shoot on.",
    tone: "mustard",
  },
  { name: "Bedroom Two", note: "A whole new mood for The Double Cheek.", tone: "oxblood" },
  { name: "Bedroom Three", note: "Included in The Whole Cheek.", tone: "navy" },
  {
    name: "The Shipwrecked Tiki Bar & Garden",
    note: "Home of a 1956 Pink Frigidaire stove. Book it alone or add it to any package.",
    tone: "tiki",
  },
];

export default function PackagesPage() {
  return (
    <>
      <PageHero eyebrow="Packages" title="Choose your" accent="Butt-Venture.">
        <p>
          Start with the Main Cheek, show a little more, or give us your all. Pricing is on its
          way; send a request now and we&rsquo;ll confirm your date and rate personally.
        </p>
      </PageHero>

      <section className={styles.section}>
        <div className={styles.container}>
          <PackagesGrid />
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="spaces-heading">
        <div className={styles.container}>
          <SectionHeading id="spaces-heading" eyebrow="The spaces" accent="tell the whole story.">
            Change looks, change moods,
          </SectionHeading>
          <ul className={styles.spaces}>
            {spaces.map((space) => (
              <li key={space.name} className={styles.space}>
                <Photo label={space.name} tone={space.tone} ratio="4 / 5" sizes="(min-width: 64rem) 25vw, 50vw" />
                <h3 className={styles.spaceName}>{space.name}</h3>
                <p className={styles.spaceNote}>{space.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.container}>
          <p className={styles.ctaLine}>
            Not sure which cheek to turn? <em>Tell us the idea and we&rsquo;ll match the rooms.</em>
          </p>
          <div className={styles.ctaActions}>
            <ButtonLink href={site.bookCta.href} tone="light">
              {site.bookCta.label}
            </ButtonLink>
            <ButtonLink href="/contact" tone="light" variant="outline">
              Tell us your idea
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
