import type { Metadata } from "next";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/site/ButtonLink";
import { HouseRules } from "@/components/site/HouseRules";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { PageHero } from "@/components/site/PageHero";
import { Photo, type PhotoTone } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import type { SpotId } from "@/config/photo-spots";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/packages" },
  title: "Choose Your Ass-Venture",
  description:
    "Book the House of Butts in Savannah for your shoot: The Crescent Moon, The Double Cheek, The Full Moon, and opium bed elopements.",
};

type Space = {
  name: string;
  /** Short line in italics under the name. */
  tagline?: string;
  note?: string;
  tone: PhotoTone;
  photo: SpotId;
};

const spaces: Space[] = [
  {
    name: "The Opium Bedroom",
    tagline: "Lacquered Opium Opulence",
    note: "The only opium bed in Savannah bookable with one click.",
    tone: "mustard",
    photo: "packages-opium-bedroom",
  },
  {
    name: "The Duchess After Dark",
    note: "Soft, romantic, vintage. Think canopy portraits, shell pink lounging, and dreamy, feminine looks. A natural fit for brides, first-timers, and anyone who wants a gentler mood.",
    tone: "pink",
    photo: "packages-duchess",
  },
  {
    name: "The Mid-Century Mural Fever Dream",
    tone: "oxblood",
    photo: "packages-mural",
  },
  {
    name: "The Shipwrecked Tiki Bar & Garden",
    note: "Home of a 1956 Pink Frigidaire stove.",
    tone: "tiki",
    photo: "packages-tiki",
  },
];

export default async function PackagesPage() {
  const photos = await getSitePhotos();
  return (
    <>
      <PageHero photo="packages-banner" title="Choose your" accent="Ass-Venture.">
        <p>
          Exclusive renovation pricing is here! Four different two-hour packages. As hands-on or
          hands-off as you wish.
        </p>
      </PageHero>

      <section className={styles.section}>
        <div className={styles.container}>
          <PackagesGrid />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="rules-heading">
        <div className={styles.container}>
          <SectionHeading id="rules-heading" accent="(Important) Stuff">
            The Boring
          </SectionHeading>
          <HouseRules />
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="spaces-heading">
        <div className={styles.container}>
          <SectionHeading id="spaces-heading" accent="tell the whole story.">
            Change looks, change moods,
          </SectionHeading>
          <ul className={styles.spaces}>
            {spaces.map((space) => {
              const { src, alt, focus } = photos.one(space.photo);
              return (
                <li key={space.name} className={styles.space}>
                  <Photo
                    label={space.name}
                    src={src}
                    alt={alt}
                    focus={focus}
                    tone={space.tone}
                    ratio="4 / 5"
                    sizes="(min-width: 64rem) 25vw, 100vw"
                  />
                  <h3 className={styles.spaceName}>{space.name}</h3>
                  {space.tagline && <p className={styles.spaceTagline}>{space.tagline}</p>}
                  {space.note && <p className={styles.spaceNote}>{space.note}</p>}
                </li>
              );
            })}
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
