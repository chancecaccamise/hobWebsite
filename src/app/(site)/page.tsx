import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site, siteConfig } from "@/config/site";
import { Attribution } from "@/components/site/Attribution";
import { BrainBrothelEssay } from "@/components/site/BrainBrothelEssay";
import { ButtonLink } from "@/components/site/ButtonLink";
import { HouseRules } from "@/components/site/HouseRules";
import { Marquee } from "@/components/site/Marquee";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { Photo } from "@/components/site/Photo";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SwapGallery } from "@/components/site/SwapGallery";
import { Wordmark } from "@/components/site/Wordmark";
import type { SpotId } from "@/config/photo-spots";
import { isWide } from "@/lib/site-photo-types";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "./home.module.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// The questions people arrive with.
const questions = [
  "Whose butt is that?",
  "How did people poop in opium dens?",
  "Where are my pants?",
  "Why does nobody know about Savannah’s Chinatown in the 1880s?",
  "Why was Shanghai called the Paris of The East?",
  "Who was that forgotten gay author that lived in the De Soto Hotel and wrote Shanghai Express?",
  "What happened to gaysavannah.com?",
];

// Each service shows its first photo large, with any others in a row below;
// clicking one of those swaps it with the large one.
const services: {
  title: string;
  body: string[];
  /** Which photos, from src/config/photo-spots.ts. */
  photos: SpotId;
  link: { href: string; label: string };
}[] = [
  {
    title: "Calendar Shoots",
    body: [
      "Get that crazy office calendar shoot out of the group chat. We’ll handle creative direction, wrangling, photography, and editing.",
    ],
    photos: "home-calendar-shoots",
    link: { href: "/book", label: "Plan a calendar shoot" },
  },
  {
    title: "Styled Shoots",
    body: [
      "Where else are you going to find a 1956 Pink Frigidaire stove in the middle of a tiki garden? House of Butts will never look this deranged again. Book that dystopian shoot no one thinks you’ll go through with.",
    ],
    photos: "home-styled-shoots",
    link: { href: "/book", label: "Book a styled shoot" },
  },
  {
    title: "Boudoir and Dudeoir",
    body: [
      "If the coordination woes of a boudoir shoot have prevented you from capturing your posterior for posterity, the struggle ends here. We provide hair & makeup, wardrobe, creative direction, photography, editing, and moral support.",
      "Clients with their own photographers are also welcome.",
    ],
    photos: "home-boudoir",
    link: { href: "/book", label: "Book a boudoir shoot" },
  },
  {
    title: "Gay Elopements",
    body: [
      "Madame Kiki Dy is also ordained! House of Butts can give you Vegas kitsch with Savannah class. Kiki will dress for your occasion (no request is too outlandish — crocheted American star bikini with a pope’s hat? Been there, done that) and use her tenure as an award-winning journalist to tailor a ceremony to your taste, tales, and wit. Where else can you elope in not one but two opium beds?",
    ],
    photos: "home-elopements",
    link: { href: "/contact?about=elopement", label: "Plan your elopement" },
  },
  {
    title: "Socratic Circles, Creative Consultations, Getting Out of A Rut",
    body: [
      "Staring at another sterile white cyclorama? Come pull your campaign, brain, or brand out of a creative constipation. Bring us a half-baked mood board—or nothing at all—and we’ll help you build a set, concept, shot list, story, and more around our archives and sets.",
    ],
    photos: "home-creative",
    link: { href: "/contact", label: "Brainstorm with us" },
  },
];

// The end of the tagline, which the hero turns into a link.
const BRAIN_BROTHEL = "Brain Brothel";

export default async function Home() {
  const photos = await getSitePhotos();
  const hero = photos.one("home-hero");
  const manifesto = photos.one("home-manifesto");
  const peek = photos.one("home-peek");
  const kiki = photos.one("home-kiki");
  const wesley = photos.one("home-wesley");
  const cover = photos.one("home-magazine");
  const closing = photos.one("home-closing");

  return (
    <>
      {/* Hero */}
      <section className={styles.hero}>
        <Image
          src={hero.src}
          alt={hero.alt}
          fill
          preload
          placeholder={hero.src.blurDataURL ? "blur" : "empty"}
          sizes="100vw"
          className={styles.heroImage}
          style={{ objectPosition: hero.focus }}
        />
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            <Wordmark variant="stacked" tone="light" width={620} preload className={styles.heroWordmark} />
            <span className={styles.heroTagline}>
              {site.tagline.replace(BRAIN_BROTHEL, "")}
              {/* Jumps down to "What's a Brain Brothel?" */}
              <Link href="#brain-brothel" className={styles.brainBrothel}>
                {BRAIN_BROTHEL}
                <span className={styles.brainBrothelArrow} aria-hidden="true">
                  ↓
                </span>
              </Link>
            </span>
          </h1>
          <div className={styles.heroActions}>
            <ButtonLink href={site.bookCta.href} tone="light">
              {site.bookCta.label}
            </ButtonLink>
            <ButtonLink href="/packages" tone="light" variant="outline">
              Choose your Ass-Venture
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className={styles.intro} aria-labelledby="intro-heading">
        <div className={`${styles.container} ${styles.introGrid}`}>
          <div className={styles.introColumn}>
            <h2 id="intro-heading" className={styles.introLead}>
              For five years, Madame Kiki Dy&rsquo;s home has been a revolving door of deviants,
              diplomats, and dignitaries.
            </h2>
            <div>
              <p className={styles.introLabel}>All of them arrived with two requests:</p>
              <p className={styles.introRequests}>
                &lsquo;May I put my butt on the wall?&rsquo; <span>and</span> &lsquo;May I do a
                photo shoot in the opium bed?&rsquo;
              </p>
            </div>
          </div>

          <div className={styles.questions}>
            <p className={styles.introLabel}>And a million questions:</p>
            <ul className={styles.questionList}>
              {questions.map((question) => (
                <li key={question}>{question} </li>
              ))}
            </ul>
          </div>

          <div className={styles.answers}>
            <p>
              The request for a photo shoot, dear friends, is now bookable in our boudoir studio. And
              the answers for the keister of questions live in our in-home and online brain brothels.
            </p>
            <p>
              But don&rsquo;t despair &mdash; A select few will be anointed by Madame Kiki Dy to
              immortalize their butt forevermore in the House of Butts.
            </p>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className={styles.manifesto}>
        <Image
          src={manifesto.src}
          alt=""
          fill
          placeholder={manifesto.src.blurDataURL ? "blur" : "empty"}
          sizes="100vw"
          className={styles.manifestoImage}
          style={{ objectPosition: manifesto.focus }}
        />
        <div className={styles.container}>
          <blockquote className={styles.manifestoLine}>
            &ldquo;The world is filled with too many assholes
            <em> and not enough ass.&rdquo;</em>
          </blockquote>
          <Attribution />
          <p className={styles.manifestoBody}>
            To fix this, the House of Butts is now available to book for your photoshoots,
            brandshoots, film, and intellectual curiosities.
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
            <Photo
              label="Madame Kiki Dy in the opium bed"
              src={peek.src}
              alt={peek.alt}
              ratio="4 / 5"
              focus={peek.focus}
            />
            <div className={styles.peekText}>
              <SectionHeading
                id="peek-heading"
                accent="For now, sneak a peek at our crack and lock in renovation rates."
              >
                We&rsquo;ll be fully pantsed in the new year.
              </SectionHeading>
              <p className={styles.peekBody}>
                Artifacts and oddities strewn through the parlor, a 1956 Pink Frigidaire stove
                stranded in a tiki garden, and mid-renovation chaos you can&rsquo;t fake on a
                soundstage. Once every artifact finds its home, this scene of delightful dystopia
                would be a big pain (and price) to recreate.
              </p>
              <ButtonLink href="/packages" variant="text">
                See the packages
              </ButtonLink>
            </div>
          </div>
        </div>
        <PhotoStrip label="Photos from around the house">
          {photos.all("home-carousel").map(({ id, src, alt, focus }) => (
            <li key={id} data-wide={isWide(src) || undefined}>
              <Photo
                label={alt}
                src={src}
                focus={focus}
                ratio={isWide(src) ? "4 / 3" : "2 / 3"}
                sizes={isWide(src) ? "(min-width: 48rem) 44rem, 85vw" : "(min-width: 64rem) 22rem, 75vw"}
              />
            </li>
          ))}
        </PhotoStrip>
      </section>

      {/* Services */}
      <section className={styles.services} aria-labelledby="services-heading">
        <div className={styles.container}>
          <SectionHeading id="services-heading" accent="and the rest is up to you.">
            Five ways in,
          </SectionHeading>
          <ol className={styles.serviceList}>
            {services.map((s, i) => (
              <li key={s.title} className={styles.service}>
                <div className={styles.servicePhotos}>
                  <SwapGallery photos={photos.all(s.photos)} />
                </div>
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
              tone="light"
              accent="“Our live-in models have flexible schedules, limbs, and morals.”"
            >
              Photographer with a wild idea?
            </SectionHeading>
            <Attribution />
            <ButtonLink href="/contact" tone="light">
              Tell us your idea
            </ButtonLink>
          </div>
          <div className={styles.modelsPhotos}>
            <Photo
              label="Madame Kiki Dy"
              src={kiki.src}
              alt={kiki.alt}
              focus={kiki.focus}
              ratio="3 / 4"
              caption="Madame Kiki Dy"
              sizes="(min-width: 56rem) 25vw, 50vw"
            />
            <Photo
              label="Wesley"
              src={wesley.src}
              alt={wesley.alt}
              focus={wesley.focus}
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
            <SectionHeading id="packages-heading" accent="Ass-Venture.">
              Choose your
            </SectionHeading>
            <div className={styles.packagesNote}>
              <p className={styles.packagesKicker}>Exclusive renovation pricing is here!</p>
              <p>Four different two-hour packages. As hands-on or hands-off as you wish.</p>
            </div>
          </div>
          <PackagesGrid />
          <div className={styles.boring}>
            <h3 className={styles.boringTitle}>The Boring (Important) Stuff</h3>
            <HouseRules />
          </div>
        </div>
      </section>

      {/* Brain Brothel: where the button in the hero leads. */}
      <section id="brain-brothel" className={styles.brain} aria-labelledby="brain-heading">
        <div className={`${styles.container} ${styles.brainGrid}`}>
          <div className={styles.brainHead}>
            <SectionHeading
              id="brain-heading"
              accent={<>We&rsquo;re figuring it out too &ndash; and you can follow along.</>}
            >
              What&rsquo;s a Brain Brothel?
            </SectionHeading>
            <div className={styles.brainSignup}>
              <p>Sign up to be the first to know about our history tours.</p>
              <NewsletterForm tone="dark" look="pill" button="Sign me up" />
            </div>
          </div>
          <BrainBrothelEssay />
        </div>
      </section>

      {/* Magazine teaser */}
      <section className={styles.magazine} aria-labelledby="magazine-heading">
        <div className={`${styles.container} ${styles.magazineGrid}`}>
          <div className={styles.magazinePlate}>
            <Photo
              src={cover.src}
              label={cover.alt}
              focus={cover.focus}
              ratio="408 / 530"
              sizes="22rem"
              className={styles.magazineCover}
            />
          </div>
          <div className={styles.magazineText}>
            <SectionHeading
              id="magazine-heading"
              accent="A Repository for Extraneous History"
            >
              Butts Magazine
            </SectionHeading>
            {!siteConfig.substack && <p className={styles.magazineLead}>Coming soon&hellip;</p>}
            {siteConfig.substack && (
              <ButtonLink href={siteConfig.substack} target="_blank" rel="noopener noreferrer">
                Read on Substack
              </ButtonLink>
            )}
            <Link href="/magazine" className={styles.magazineLink}>
              Read why we&rsquo;re doing this →
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className={styles.closing}>
        <Image
          src={closing.src}
          alt=""
          fill
          placeholder={closing.src.blurDataURL ? "blur" : "empty"}
          sizes="100vw"
          className={styles.closingImage}
          style={{ objectPosition: closing.focus }}
        />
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
