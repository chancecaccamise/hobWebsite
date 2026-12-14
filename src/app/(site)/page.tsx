import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site, siteConfig } from "@/config/site";
import { BrainBrothelEssay } from "@/components/site/BrainBrothelEssay";
import { ButtonLink } from "@/components/site/ButtonLink";
import { HouseRules } from "@/components/site/HouseRules";
import { Marquee } from "@/components/site/Marquee";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { PackagesGrid } from "@/components/site/PackagesGrid";
import { Photo } from "@/components/site/Photo";
import { PhotoStrip } from "@/components/site/PhotoStrip";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SwapGallery, type Shot } from "@/components/site/SwapGallery";
import { Wordmark } from "@/components/site/Wordmark";
import boudoir from "@/assets/boudoir.jpg";
import buttWall from "@/assets/butt-wall.jpg";
import calendarShoot from "@/assets/calendar-shoot.jpg";
import buttPrints from "@/assets/home/butt-prints.jpg";
import buttWallHug from "@/assets/home/butt-wall-hug.jpg";
import dudeoir from "@/assets/home/dudeoir.jpg";
import elopementBouquets from "@/assets/home/elopement-bouquets.jpg";
import elopementChandelier from "@/assets/home/elopement-chandelier.jpg";
import elopementKiss from "@/assets/home/elopement-kiss.jpg";
import elopementOfficiant from "@/assets/home/elopement-officiant.jpg";
import elopementPorch from "@/assets/home/elopement-porch.jpg";
import frigidaire from "@/assets/home/frigidaire.jpg";
import fujiMural from "@/assets/home/fuji-mural.jpg";
import kikiTikiBar from "@/assets/home/kiki-tiki-bar.jpg";
import lifeRing from "@/assets/home/life-ring.jpg";
import opiumBedStretch from "@/assets/home/opium-bed-stretch.jpg";
import paintBottle from "@/assets/home/paint-bottle.jpg";
import porchPinch from "@/assets/home/porch-pinch.jpg";
import robeThrone from "@/assets/home/robe-throne.jpg";
import sprayCan from "@/assets/home/spray-can.jpg";
import tikiCrew from "@/assets/home/tiki-crew.jpg";
import vanity from "@/assets/home/vanity.jpg";
import coverMarch from "@/assets/magazine/cover-march.jpg";
import opiumBed from "@/assets/opium-bed.jpg";
import sexton1 from "@/assets/sexton/sexton-1.jpg";
import sexton2 from "@/assets/sexton/sexton-2.jpg";
import sexton3 from "@/assets/sexton/sexton-3.jpg";
import sexton4 from "@/assets/sexton/sexton-4.jpg";
import sexton5 from "@/assets/sexton/sexton-5.jpg";
import sexton6 from "@/assets/sexton/sexton-6.jpg";
import wesley from "@/assets/wesley.jpg";
import styles from "./home.module.css";

const isWide = (shot: Shot) => shot.src.width > shot.src.height;

export const metadata: Metadata = { alternates: { canonical: "/" } };

// The house mid-renovation, shown as a horizontal strip.
const peek: Shot[] = [
  {
    src: porchPinch,
    alt: "On the porch, Madame Kiki pinches a man in black briefs with a mannequin arm while another flashes his trench coat",
  },
  { src: lifeRing, alt: "A shirtless man wearing a painted life ring tosses dollar bills beside two mannequins" },
  { src: sexton1, alt: "A model peeks out from behind a mannequin torso in the kitchen and winks" },
  { src: buttWallHug, alt: "Madame Kiki, arms flung wide, in front of a wall covered in painted butt prints" },
  {
    src: robeThrone,
    alt: "A long-haired man in a velvet robe and plaid boxers lounges among the renovation boxes, can in hand",
  },
  {
    src: sexton2,
    alt: "A model in a cowboy hat and star tinsel hides behind a paper fan beside a friend holding up a cheeky print",
  },
  {
    src: fujiMural,
    alt: "Madame Kiki sits cross-legged on a table in front of a mural of Mount Fuji and a woman drinking tea",
  },
  { src: sexton3, alt: "One model carries another, shirtless in cutoff shorts, across the porch of a lavender house" },
  {
    src: sexton4,
    alt: "Four models in sunglasses, a trench coat and a tricolor ski mask pose with a candelabra in the hallway",
  },
  { src: buttPrints, alt: "Someone in striped shorts adds a fresh butt print to the painted wall" },
  {
    src: sexton5,
    alt: "A model in a bucket hat rides an exercise bike in the garden, cradling a mannequin torso and a bottle",
  },
  {
    src: sexton6,
    alt: "A model in corduroy overalls on the tiki bar beside the pink 1956 Frigidaire, swigging from a giant paint tube",
  },
];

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
  photos: Shot[];
  link: { href: string; label: string };
}[] = [
  {
    title: "Calendar Shoots",
    body: [
      "Get that crazy office calendar shoot out of the group chat. We’ll handle creative direction, wrangling, photography, and editing.",
    ],
    photos: [
      {
        src: calendarShoot,
        alt: "A tattooed man with a mustache leans back in a wicker chair, eyes closed, a shell-shaped sink in his lap",
        focus: "50% 30%",
      },
    ],
    link: { href: "/book", label: "Plan a calendar shoot" },
  },
  {
    title: "Styled Shoots",
    body: [
      "Where else are you going to find a 1956 Pink Frigidaire stove in the middle of a tiki garden? House of Butts will never look this deranged again. Book that dystopian shoot no one thinks you’ll go through with.",
    ],
    photos: [
      {
        src: frigidaire,
        alt: "Someone in a leather jacket faces the tangled wiring in the back of the pink 1956 Frigidaire stove",
        focus: "50% 70%",
      },
    ],
    link: { href: "/book", label: "Book a styled shoot" },
  },
  {
    title: "Boudoir and Dudeoir",
    body: [
      "If the coordination woes of a boudoir shoot have prevented you from capturing your posterior for posterity, the struggle ends here. We provide hair & makeup, wardrobe, creative direction, photography, editing, and moral support.",
      "Clients with their own photographers are also welcome.",
    ],
    photos: [
      {
        src: vanity,
        alt: "Madame Kiki in black lace and red beads, caught in the mirror of an antique vanity",
        focus: "50% 35%",
      },
      { src: opiumBedStretch, alt: "Madame Kiki in a long cream robe sits on the edge of the carved opium bed" },
      {
        src: dudeoir,
        alt: "A bearded man lounges in the opium bed under a white fur, head propped on his hand",
        focus: "90% 50%",
      },
    ],
    link: { href: "/book", label: "Book a boudoir shoot" },
  },
  {
    title: "Gay Elopements",
    body: [
      "Madame Kiki is also ordained! House of Butts can give you Vegas kitsch with Savannah class. Kiki will dress for your occasion (no request is too outlandish — crocheted American star bikini with a pope’s hat? Been there, done that) and use her tenure as an award-winning journalist to tailor a ceremony to your taste, tales, and wit. Where else can you elope in not one but two opium beds?",
    ],
    photos: [
      {
        src: elopementBouquets,
        alt: "Two grooms holding bouquets at the tiki bar, with Madame Kiki between them in a pope’s hat and crocheted bikini",
        focus: "50% 35%",
      },
      { src: elopementKiss, alt: "The grooms kiss Madame Kiki on both cheeks in the tiki garden" },
      { src: elopementChandelier, alt: "The newlyweds and Madame Kiki laugh under the chandelier by the opium bed" },
      { src: elopementOfficiant, alt: "Madame Kiki in a pope’s hat at the tiki bar at dusk" },
      { src: elopementPorch, alt: "Madame Kiki strikes a pose on the porch steps beside a smiling guest" },
    ],
    link: { href: "/contact?about=elopement", label: "Plan your elopement" },
  },
  {
    title: "Socratic Circles, Creative Consultations, Getting Out of A Rut",
    body: [
      "Staring at another sterile white cyclorama? Come pull your campaign, brain, or brand out of a creative constipation. Bring us a half-baked mood board—or nothing at all—and we’ll help you build a set, concept, shot list, story, and more around our archives and sets.",
    ],
    photos: [
      { src: paintBottle, alt: "Madame Kiki peeks over a giant paint bottle labelled Nature’s Pigments", focus: "50% 45%" },
      {
        src: porchPinch,
        alt: "Props in play on the porch: a mannequin arm, a trench coat and a pair of tight black briefs",
        focus: "35% 50%",
      },
      { src: sprayCan, alt: "Madame Kiki grimaces beside the half-covered tiki bar, spray can in hand", focus: "50% 65%" },
    ],
    link: { href: "/contact", label: "Brainstorm with us" },
  },
];

// The end of the tagline, which the hero turns into a link.
const BRAIN_BROTHEL = "Brain Brothel";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className={styles.hero}>
        <Image
          src={tikiCrew}
          alt="Madame Kiki and nine friends in boxers, fur hats and streamers, draped around the tiki bar"
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className={styles.heroImage}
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
              For five years, Madame Kiki&rsquo;s home has been a revolving door of deviants,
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
              But don&rsquo;t despair &mdash; A select few will be anointed by Madame Kiki to
              immortalize their butt forevermore in the House of Butts.
            </p>
          </div>
        </div>
      </section>

      {/* Manifesto */}
      <section className={styles.manifesto}>
        <Image
          src={buttWall}
          alt=""
          fill
          placeholder="blur"
          sizes="100vw"
          className={styles.manifestoImage}
        />
        <div className={styles.container}>
          <p className={styles.manifestoLine}>
            The world is filled with too many assholes
            <em> and not enough ass.</em>
          </p>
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
              label="Madame Kiki in the opium bed"
              src={boudoir}
              alt="Madame Kiki in an open silk robe lounges in the carved opium bed, looking straight at you"
              ratio="4 / 5"
              focus="50% 40%"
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
          {peek.map((shot) => (
            <li key={shot.alt} data-wide={isWide(shot) || undefined}>
              <Photo
                label={shot.alt}
                src={shot.src}
                ratio={isWide(shot) ? "4 / 3" : "2 / 3"}
                sizes={isWide(shot) ? "(min-width: 48rem) 44rem, 85vw" : "(min-width: 64rem) 22rem, 75vw"}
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
                  <SwapGallery photos={s.photos} />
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
              accent="Our live-in models have flexible schedules, limbs, and morals."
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
              src={kikiTikiBar}
              alt="Madame Kiki at the tiki bar in black lace and feathers, goblet in hand, peering over her sunglasses"
              focus="50% 60%"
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
              src={coverMarch}
              label="Butts Magazine cover: an antique print of a crowd of women marching with pikes and a cannon"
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
          src={opiumBed}
          alt=""
          fill
          placeholder="blur"
          sizes="100vw"
          className={styles.closingImage}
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
