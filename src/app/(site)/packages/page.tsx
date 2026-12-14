import type { Metadata } from "next";
import type { StaticImageData } from "next/image";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/site/ButtonLink";
import { HouseRules } from "@/components/site/HouseRules";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { PageHero } from "@/components/site/PageHero";
import { Photo, type PhotoTone } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import muralRoom from "@/assets/home/mural-room.jpg";
import opiumBed from "@/assets/home/opium-bed-stretch.jpg";
import vanity from "@/assets/home/vanity.jpg";
import tikiBar from "@/assets/sexton/sexton-6.jpg";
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
  /** Shows a placeholder until there's a photo. */
  src?: StaticImageData;
  alt?: string;
  focus?: string;
};

const spaces: Space[] = [
  {
    name: "The Opium Bedroom",
    tagline: "Lacquered Opium Opulence",
    note: "The only opium bed in Savannah bookable with one click.",
    tone: "mustard",
    src: opiumBed,
    alt: "Madame Kiki in a long cream robe sits on the edge of the carved opium bed, under a glass chandelier",
  },
  {
    name: "The Duchess After Dark",
    note: "Soft, romantic, vintage. Think canopy portraits, shell pink lounging, and dreamy, feminine looks. A natural fit for brides, first-timers, and anyone who wants a gentler mood.",
    tone: "pink",
    src: vanity,
    alt: "Madame Kiki in black lace and red beads, caught in the mirror of an antique vanity",
    focus: "50% 35%",
  },
  {
    name: "The Mid-Century Mural Fever Dream",
    tone: "oxblood",
    src: muralRoom,
    alt: "Madame Kiki sits cross-legged on a table between green leather booths, in front of a mural of Mount Fuji and a woman with a teacup",
    // Keeps both Kiki and the woman in the mural in the upright crop.
    focus: "67% 50%",
  },
  {
    name: "The Shipwrecked Tiki Bar & Garden",
    note: "Home of a 1956 Pink Frigidaire stove.",
    tone: "tiki",
    src: tikiBar,
    alt: "A model in corduroy overalls on the tiki bar beside the pink 1956 Frigidaire, swigging from a giant paint tube",
  },
];

export default function PackagesPage() {
  return (
    <>
      <PageHero title="Choose your" accent="Ass-Venture.">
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
            {spaces.map((space) => (
              <li key={space.name} className={styles.space}>
                <Photo
                  label={space.name}
                  src={space.src}
                  alt={space.alt}
                  focus={space.focus}
                  tone={space.tone}
                  ratio="4 / 5"
                  // A wide photo cropped upright is shown at about twice its frame's width.
                  sizes={
                    space.src && space.src.width > space.src.height
                      ? "(min-width: 64rem) 48vw, 190vw"
                      : "(min-width: 64rem) 25vw, 100vw"
                  }
                />
                <h3 className={styles.spaceName}>{space.name}</h3>
                {space.tagline && <p className={styles.spaceTagline}>{space.tagline}</p>}
                {space.note && <p className={styles.spaceNote}>{space.note}</p>}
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
