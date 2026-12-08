import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Marquee } from "@/components/site/Marquee";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { Photo, type PhotoTone } from "@/components/site/Photo";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Wordmark } from "@/components/site/Wordmark";
import hero from "@/assets/hero.jpg";
import kiki from "@/assets/kiki.jpg";
import wesley from "@/assets/wesley.jpg";
import styles from "./home.module.css";

// Peek-gallery and service photos are placeholders until the real shots
// arrive. Each `photo` label says which shot goes there; add `src` to swap one in.
const peek: { label: string; tone: PhotoTone }[] = [
  { label: "Sexton shoot: the group shot", tone: "oxblood" },
  { label: "Sexton shoot: the mannequins", tone: "mustard" },
  { label: "Sexton shoot: behind the scenes", tone: "navy" },
  { label: "Sexton shoot: the vanity", tone: "pink" },
  { label: "Sexton shoot: the tiki garden", tone: "tiki" },
];

const services: {
  title: string;
  body: string[];
  photo: string;
  tone: PhotoTone;
  link: { href: string; label: string };
}[] = [
  {
    title: "Calendar Shoots",
    body: [
      "Get that crazy office calendar shoot out of the group chat. We'll handle creative direction, wrangling, photography, and editing.",
    ],
    photo: "Pages from the Sexton calendar",
    tone: "mustard",
    link: { href: "/book", label: "Plan a calendar shoot" },
  },
  {
    title: "Styled Shoots",
    body: [
      "Where else are you going to find a 1956 Pink Frigidaire stove in the middle of a tiki garden? House of Butts will never look this deranged again. Book that dystopian shoot no one thinks you'll go through with.",
    ],
    photo: "Behind the scenes at Colette's shoot",
    tone: "pink",
    link: { href: "/book", label: "Book a styled shoot" },
  },
  {
    title: "Boudoir",
    body: [
      "If the coordination woes of a boudoir shoot have prevented you from capturing your posterior for posterity, the struggle ends here. We provide hair & makeup, wardrobe, creative direction, photography, editing, and moral support.",
      "Clients with their own photographers are also welcome.",
    ],
    photo: "The pre-reno shoot and the Sexton vanity",
    tone: "oxblood",
    link: { href: "/book", label: "Book a boudoir shoot" },
  },
  {
    title: "Getting Out of a Rut",
    body: [
      "Seriously, the mid-renovation chaos has taken a few of us out of a creative coma. Now is a great time to come with an open mind and brainstorm the possibilities of HoB for your brand.",
    ],
    photo: "Props and renovation chaos from the Sexton shoot",
    tone: "navy",
    link: { href: "/contact", label: "Brainstorm with us" },
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className={styles.hero}>
        <Image
          src={hero}
          alt="Madame Kiki lounging in the carved teak opium bed"
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className={styles.heroImage}
        />
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            <Wordmark variant="stacked" tone="light" width={620} preload className={styles.heroWordmark} />
            <span className={styles.heroTagline}>{site.tagline}</span>
          </h1>
          <div className={styles.heroActions}>
            <ButtonLink href={site.bookCta.href} tone="light">
              {site.bookCta.label}
            </ButtonLink>
            <ButtonLink href="/packages" tone="light" variant="outline">
              Choose your Butt-Venture
            </ButtonLink>
          </div>
        </div>
        <p className={styles.heroCaption}>
          <span>The Opium Bedroom</span>
          <span>{site.location}</span>
        </p>
      </section>

      {/* Intro */}
      <section className={styles.intro} aria-labelledby="intro-heading">
        <div className={styles.container}>
          <p className={styles.kicker}>Now booking · Photoshoots, brandshoots &amp; film</p>
          <h2 id="intro-heading" className={styles.introLead}>
            For five years, Madame Kiki&rsquo;s home has been a revolving door of deviants,
            diplomats, and dignitaries.
          </h2>
          <div className={styles.introBody}>
            <p>
              All of whom arrived with two requests: &lsquo;when can I put my butt on the
              wall?&rsquo; and &lsquo;when can I do a photo shoot in the opium bed?&rsquo;
            </p>
            <p className={styles.introAnswer}>The answer, dear friends, is now.</p>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className={styles.manifesto}>
        <div className={styles.container}>
          <p className={styles.manifestoLine}>
            The world is filled with too many assholes
            <em> and not enough ass.</em>
          </p>
          <p className={styles.manifestoBody}>
            To fix this, the House of Butts is now available to book for your photoshoots,
            brandshoots, and film.
          </p>
          <ButtonLink href={site.bookCta.href} tone="light">
            {site.bookCta.label}
          </ButtonLink>
        </div>
      </section>

      <Marquee
        label="What you can book"
        items={[
          "Photoshoots",
          "Brandshoots",
          "Film",
          "Boudoir",
          "Calendar shoots",
          "Styled shoots",
          "The opium bed",
          "The Shipwrecked Tiki Bar",
        ]}
      />

      {/* Sneak a peek */}
      <section className={styles.peek} aria-labelledby="peek-heading">
        <div className={styles.container}>
          <div className={styles.peekHead}>
            <SectionHeading
              id="peek-heading"
              index="01"
              eyebrow="Under construction"
              accent="For now, you can sneak a peek at our crack and save."
            >
              We&rsquo;ll be fully pantsed in the new year.
            </SectionHeading>
            <ButtonLink href="/packages#renovation-shoot" variant="text">
              See the Renovation Shoot
            </ButtonLink>
          </div>
        </div>
        <ul className={styles.peekStrip} aria-label="Photos from the Sexton shoot">
          {peek.map((p) => (
            <li key={p.label}>
              <Photo label={p.label} tone={p.tone} ratio="3 / 4" sizes="(min-width: 64rem) 28vw, 75vw" />
            </li>
          ))}
        </ul>
      </section>

      {/* Services */}
      <section className={styles.services} aria-labelledby="services-heading">
        <div className={styles.container}>
          <SectionHeading id="services-heading" index="02" eyebrow="What we shoot" accent="and the rest is up to you.">
            Four ways in,
          </SectionHeading>
          <ol className={styles.serviceList}>
            {services.map((s, i) => (
              <li key={s.title} className={styles.service}>
                <Photo label={s.photo} tone={s.tone} ratio="4 / 5" className={styles.servicePhoto} />
                <div className={styles.serviceText}>
                  <span className={styles.serviceIndex}>{String(i + 1).padStart(2, "0")}</span>
                  <h3 className={styles.serviceTitle}>{s.title}</h3>
                  {s.body.map((para) => (
                    <p key={para} className={styles.serviceBody}>
                      {para}
                    </p>
                  ))}
                  <ButtonLink href={s.link.href} variant="text">
                    {s.link.label}
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Photographers */}
      <section className={styles.models} aria-labelledby="models-heading">
        <div className={`${styles.container} ${styles.modelsGrid}`}>
          <div className={styles.modelsText}>
            <SectionHeading
              id="models-heading"
              index="03"
              eyebrow="For photographers"
              tone="light"
              accent="Our live-in models have flexible schedules and morals."
            >
              Photographer with a wild idea?
            </SectionHeading>
            <ButtonLink href="/contact" tone="light">
              Tell us your idea
            </ButtonLink>
          </div>
          <div className={styles.modelsPhotos}>
            <Photo
              label="Madame Kiki"
              src={kiki}
              alt="Madame Kiki in tie-dye overalls, holding a mannequin arm and a bottle of stout"
              focus="50% 25%"
              ratio="3 / 4"
              caption="Madame Kiki"
              sizes="(min-width: 56rem) 25vw, 50vw"
            />
            <Photo
              label="Wesley"
              src={wesley}
              alt="Wesley grinning in a kitchen apron, holding up a stacked sandwich"
              ratio="3 / 4"
              caption="Wesley"
              sizes="(min-width: 56rem) 25vw, 50vw"
              className={styles.offset}
            />
          </div>
        </div>
      </section>

      {/* Packages */}
      <section className={styles.packages} id="packages" aria-labelledby="packages-heading">
        <div className={styles.container}>
          <div className={styles.packagesHead}>
            <SectionHeading id="packages-heading" index="04" eyebrow="Packages" accent="Butt-Venture.">
              Choose your
            </SectionHeading>
            <p className={styles.packagesNote}>
              Pricing is on its way. Send a booking request now and we&rsquo;ll confirm your
              date and rate personally.
            </p>
          </div>
          <PackagesGrid />
        </div>
      </section>

      {/* Magazine teaser */}
      <section className={styles.magazine} aria-labelledby="magazine-heading">
        <div className={`${styles.container} ${styles.magazineGrid}`}>
          <Photo label="An artifact from the Butts archive" tone="navy" ratio="4 / 5" />
          <div className={styles.magazineText}>
            <SectionHeading
              id="magazine-heading"
              index="05"
              eyebrow="Coming soon…"
              accent="A Repository for Extraneous History"
            >
              Butts Magazine
            </SectionHeading>
            <p className={styles.magazineLead}>
              What&rsquo;s a Brain Brothel? We&rsquo;re figuring it out too &ndash; and you can
              follow along.
            </p>
            <NewsletterForm tone="dark" button="Follow along" />
            <Link href="/magazine" className={styles.magazineLink}>
              Read why we&rsquo;re doing this →
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className={styles.closing}>
        <div className={styles.container}>
          <Wordmark variant="heart" tone="light" width={44} alt="" />
          <p className={styles.closingLine}>
            Book that shoot no one thinks
            <em> you&rsquo;ll go through with.</em>
          </p>
          <ButtonLink href={site.bookCta.href} tone="light">
            {site.bookCta.label}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
