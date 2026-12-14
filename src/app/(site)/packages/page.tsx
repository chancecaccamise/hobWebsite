import type { Metadata } from "next";
import type { StaticImageData } from "next/image";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/site/ButtonLink";
import { HouseRules } from "@/components/site/HouseRules";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { PageHero } from "@/components/site/PageHero";
import { Photo, type PhotoTone } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import buttPrintRoom from "@/assets/home/butt-print-room.jpg";
import muralRoom from "@/assets/home/mural-room.jpg";
import opiumBed from "@/assets/home/opium-bed-stretch.jpg";
import tikiBar from "@/assets/sexton/sexton-6.jpg";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/packages" },
  title: "Choose Your Ass-Venture",
  description:
    "Book the House of Butts in Savannah for your shoot: The Crescent Moon, The Double Cheek, The Full Moon, and opium bed elopements.",
};

// Only facts from the brief so far; add room details as they're written.
// Spaces without a photo show a placeholder.
const spaces: { name: string; note: string; tone: PhotoTone; src?: StaticImageData; alt?: string; focus?: string }[] = [
  {
    name: "The Opium Bedroom",
    note: "One room, one legendary bed. The only opium bed in the US available to shoot on.",
    tone: "mustard",
    src: opiumBed,
    alt: "Madame Kiki in a long cream robe sits on the edge of the carved opium bed, under a glass chandelier",
  },
  {
    name: "Bedroom Two",
    note: "A whole new mood.",
    tone: "oxblood",
    src: muralRoom,
    alt: "Madame Kiki sits cross-legged on a table between green leather booths, in front of a mural of Mount Fuji and a woman with a teacup",
    // Keeps both Kiki and the woman in the mural in the upright crop.
    focus: "67% 50%",
  },
  {
    name: "Bedroom Three",
    note: "One more place to change looks.",
    tone: "navy",
    src: buttPrintRoom,
    alt: "A white wall covered in painted butt prints, hearts and signatures, behind a worn red leather armchair",
    // The painted wall and the armchair, rather than the door.
    focus: "72% 50%",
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
