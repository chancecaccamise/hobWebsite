// Every photo on the website that admins can change (Admin → Website → Photos),
// with the original photos each spot starts out with. What admins change is
// stored in the database; see src/lib/site-photos.ts.
//
// To add a spot: add it here, then show it on the page with getSitePhotos().
// Don't rename a spot or an original's key once it's live, since saved changes
// refer to them.

import type { StaticImageData } from "next/image";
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
import muralRoom from "@/assets/home/mural-room.jpg";
import opiumBedStretch from "@/assets/home/opium-bed-stretch.jpg";
import paintBottle from "@/assets/home/paint-bottle.jpg";
import porchPinch from "@/assets/home/porch-pinch.jpg";
import robeThrone from "@/assets/home/robe-throne.jpg";
import sprayCan from "@/assets/home/spray-can.jpg";
import tikiCrew from "@/assets/home/tiki-crew.jpg";
import vanity from "@/assets/home/vanity.jpg";
import kiki from "@/assets/kiki.jpg";
import coverHussar from "@/assets/magazine/cover-hussar.jpg";
import coverMarch from "@/assets/magazine/cover-march.jpg";
import coverPirate from "@/assets/magazine/cover-pirate.jpg";
import march from "@/assets/magazine/march.jpg";
import opiumBed from "@/assets/opium-bed.jpg";
import opiumBedroom from "@/assets/opium-bedroom.jpg";
import sexton1 from "@/assets/sexton/sexton-1.jpg";
import sexton2 from "@/assets/sexton/sexton-2.jpg";
import sexton3 from "@/assets/sexton/sexton-3.jpg";
import sexton4 from "@/assets/sexton/sexton-4.jpg";
import sexton5 from "@/assets/sexton/sexton-5.jpg";
import sexton6 from "@/assets/sexton/sexton-6.jpg";
import wesley from "@/assets/wesley.jpg";

/** The tabs in the dashboard. */
export const photoPages = [
  { id: "home", label: "Home", href: "/" },
  { id: "packages", label: "Packages", href: "/packages" },
  { id: "book", label: "Book", href: "/book" },
  { id: "contact", label: "Contact", href: "/contact" },
  { id: "magazine", label: "Magazine", href: "/magazine" },
  { id: "shop", label: "Shop", href: "/shop" },
  { id: "policies", label: "Policies", href: "/privacy" },
] as const;

export type PhotoPageId = (typeof photoPages)[number]["id"];

/** Percent from the left and from the top. */
export type Focus = [x: number, y: number];

export type OriginalPhoto = {
  key: string;
  src: StaticImageData;
  /** Leave out where the photo is only a backdrop. */
  alt?: string;
  /** The part to keep in view when the photo is cropped. */
  focus?: Focus;
};

export type Spot = {
  page: PhotoPageId;
  label: string;
  /** Helps admins find it on the page. */
  where: string;
  min: number;
  max: number;
  /**
   * How the website crops it. A list of frames applies to every photo. In a
   * "gallery" the first photo is large and the rest are small but uncropped,
   * a "carousel" has an upright and a wide shape, and "whole" never crops.
   */
  crop: { label: string; ratio: number }[] | "gallery" | "carousel" | "whole";
  /** The color the website lays over it. */
  tint?: string;
  /** Sits behind text or only decorates, so it needs no description. */
  backdrop?: boolean;
  /** A photo with fewer pixels across than this looks blurry here. */
  sharpWidth: number;
  originals: OriginalPhoto[];
};

const UPRIGHT = [{ label: "On the website", ratio: 4 / 5 }];
const COVER = [{ label: "On the website", ratio: 408 / 530 }];
const BAND = [
  { label: "On a computer", ratio: 2.4 },
  { label: "On a phone", ratio: 0.75 },
];

const one = { min: 1, max: 1 };
// Five is as many as the small row under the large photo fits.
const gallery = { min: 1, max: 5, crop: "gallery", sharpWidth: 700 } as const;

const TEAK = "rgb(58 36 22 / 0.78)";
const OXBLOOD = "rgb(107 29 34 / 0.78)";
const NAVY = "rgb(38 50 74 / 0.78)";

const banner = (page: PhotoPageId, tint: string, where = "Behind the title at the top of the page."): Spot => ({
  ...one,
  page,
  label: "Banner",
  where: `${where} The color is added for you.`,
  crop: BAND,
  tint,
  backdrop: true,
  sharpWidth: 1400,
  originals: [{ key: "butt-wall", src: buttWall, focus: [60, 50] }],
});

const spots = {
  // Home
  "home-hero": {
    ...one,
    page: "home",
    label: "Main photo",
    where: "Fills the screen at the top of the home page, behind the logo.",
    crop: [
      { label: "On a computer", ratio: 16 / 9 },
      { label: "On a phone", ratio: 0.5 },
    ],
    sharpWidth: 1800,
    originals: [
      {
        key: "tiki-crew",
        src: tikiCrew,
        alt: "Madame Kiki Dy and nine friends in boxers, fur hats and streamers, draped around the tiki bar",
        focus: [42, 50],
      },
    ],
  },
  "home-manifesto": {
    ...one,
    page: "home",
    label: "“Too many assholes” background",
    where: "Behind “The world is filled with too many assholes and not enough ass.”",
    crop: BAND,
    tint: "rgb(91 24 28 / 0.84)",
    backdrop: true,
    sharpWidth: 1400,
    originals: [{ key: "butt-wall", src: buttWall, focus: [60, 50] }],
  },
  "home-peek": {
    ...one,
    page: "home",
    label: "Sneak a peek",
    where: "Beside “We’ll be fully pantsed in the new year.”",
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [
      {
        key: "boudoir",
        src: boudoir,
        alt: "Madame Kiki Dy in an open silk robe lounges in the carved opium bed, looking straight at you",
        focus: [50, 40],
      },
    ],
  },
  "home-carousel": {
    page: "home",
    label: "Carousel",
    where: "The sliding row of photos under “Sneak a peek”.",
    min: 3,
    max: 30,
    crop: "carousel",
    sharpWidth: 700,
    originals: [
      {
        key: "porch-pinch",
        src: porchPinch,
        alt: "On the porch, Madame Kiki Dy pinches a man in black briefs with a mannequin arm while another flashes his trench coat",
      },
      {
        key: "life-ring",
        src: lifeRing,
        alt: "A shirtless man wearing a painted life ring tosses dollar bills beside two mannequins",
      },
      {
        key: "sexton-1",
        src: sexton1,
        alt: "A model peeks out from behind a mannequin torso in the kitchen and winks",
      },
      {
        key: "butt-wall-hug",
        src: buttWallHug,
        alt: "Madame Kiki Dy, arms flung wide, in front of a wall covered in painted butt prints",
      },
      {
        key: "robe-throne",
        src: robeThrone,
        alt: "A long-haired man in a velvet robe and plaid boxers lounges among the renovation boxes, can in hand",
      },
      {
        key: "sexton-2",
        src: sexton2,
        alt: "A model in a cowboy hat and star tinsel hides behind a paper fan beside a friend holding up a cheeky print",
      },
      {
        key: "fuji-mural",
        src: fujiMural,
        alt: "Madame Kiki Dy sits cross-legged on a table in front of a mural of Mount Fuji and a woman drinking tea",
      },
      {
        key: "sexton-3",
        src: sexton3,
        alt: "One model carries another, shirtless in cutoff shorts, across the porch of a lavender house",
      },
      {
        key: "sexton-4",
        src: sexton4,
        alt: "Four models in sunglasses, a trench coat and a tricolor ski mask pose with a candelabra in the hallway",
      },
      {
        key: "butt-prints",
        src: buttPrints,
        alt: "Someone in striped shorts adds a fresh butt print to the painted wall",
      },
      {
        key: "sexton-5",
        src: sexton5,
        alt: "A model in a bucket hat rides an exercise bike in the garden, cradling a mannequin torso and a bottle",
      },
      {
        key: "sexton-6",
        src: sexton6,
        alt: "A model in corduroy overalls on the tiki bar beside the pink 1956 Frigidaire, swigging from a giant paint tube",
      },
    ],
  },
  "home-calendar-shoots": {
    ...gallery,
    page: "home",
    label: "Calendar Shoots",
    where: "Number 01 under “Five ways in”.",
    originals: [
      {
        key: "calendar-shoot",
        src: calendarShoot,
        alt: "A tattooed man with a mustache leans back in a wicker chair, eyes closed, a shell-shaped sink in his lap",
        focus: [50, 30],
      },
    ],
  },
  "home-styled-shoots": {
    ...gallery,
    page: "home",
    label: "Styled Shoots",
    where: "Number 02 under “Five ways in”.",
    originals: [
      {
        key: "frigidaire",
        src: frigidaire,
        alt: "Someone in a leather jacket faces the tangled wiring in the back of the pink 1956 Frigidaire stove",
        focus: [50, 70],
      },
    ],
  },
  "home-boudoir": {
    ...gallery,
    page: "home",
    label: "Boudoir and Dudeoir",
    where: "Number 03 under “Five ways in”.",
    originals: [
      {
        key: "vanity",
        src: vanity,
        alt: "Madame Kiki Dy in black lace and red beads, caught in the mirror of an antique vanity",
        focus: [50, 35],
      },
      {
        key: "opium-bed-stretch",
        src: opiumBedStretch,
        alt: "Madame Kiki Dy in a long cream robe sits on the edge of the carved opium bed",
      },
      {
        key: "dudeoir",
        src: dudeoir,
        alt: "A bearded man lounges in the opium bed under a white fur, head propped on his hand",
        focus: [90, 50],
      },
    ],
  },
  "home-elopements": {
    ...gallery,
    page: "home",
    label: "Gay Elopements",
    where: "Number 04 under “Five ways in”.",
    originals: [
      {
        key: "elopement-bouquets",
        src: elopementBouquets,
        alt: "Two grooms holding bouquets at the tiki bar, with Madame Kiki Dy between them in a pope’s hat and crocheted bikini",
        focus: [50, 35],
      },
      {
        key: "elopement-kiss",
        src: elopementKiss,
        alt: "The grooms kiss Madame Kiki Dy on both cheeks in the tiki garden",
      },
      {
        key: "elopement-chandelier",
        src: elopementChandelier,
        alt: "The newlyweds and Madame Kiki Dy laugh under the chandelier by the opium bed",
      },
      {
        key: "elopement-officiant",
        src: elopementOfficiant,
        alt: "Madame Kiki Dy in a pope’s hat at the tiki bar at dusk",
      },
      {
        key: "elopement-porch",
        src: elopementPorch,
        alt: "Madame Kiki Dy strikes a pose on the porch steps beside a smiling guest",
      },
    ],
  },
  "home-creative": {
    ...gallery,
    page: "home",
    label: "Socratic Circles and Creative Consultations",
    where: "Number 05 under “Five ways in”.",
    originals: [
      {
        key: "paint-bottle",
        src: paintBottle,
        alt: "Madame Kiki Dy peeks over a giant paint bottle labelled Nature’s Pigments",
        focus: [50, 45],
      },
      {
        key: "porch-pinch",
        src: porchPinch,
        alt: "Props in play on the porch: a mannequin arm, a trench coat and a pair of tight black briefs",
        focus: [35, 50],
      },
      {
        key: "spray-can",
        src: sprayCan,
        alt: "Madame Kiki Dy grimaces beside the half-covered tiki bar, spray can in hand",
        focus: [50, 65],
      },
    ],
  },
  "home-kiki": {
    ...one,
    page: "home",
    label: "Madame Kiki Dy",
    where: "Beside “Photographer with a wild idea?” The caption stays “Madame Kiki Dy”.",
    crop: [{ label: "On the website", ratio: 3 / 4 }],
    sharpWidth: 700,
    originals: [
      {
        key: "kiki-tiki-bar",
        src: kikiTikiBar,
        alt: "Madame Kiki Dy at the tiki bar in black lace and feathers, goblet in hand, peering over her sunglasses",
        focus: [50, 60],
      },
    ],
  },
  "home-wesley": {
    ...one,
    page: "home",
    label: "Wesley",
    where: "Beside “Photographer with a wild idea?” The caption stays “Wesley”.",
    crop: [{ label: "On the website", ratio: 3 / 4 }],
    sharpWidth: 700,
    originals: [
      { key: "wesley", src: wesley, alt: "Wesley grinning in a kitchen apron, holding up a stacked sandwich" },
    ],
  },
  "home-magazine": {
    ...one,
    page: "home",
    label: "Butts Magazine cover",
    where: "In the Butts Magazine section.",
    crop: COVER,
    sharpWidth: 400,
    originals: [
      {
        key: "cover-march",
        src: coverMarch,
        alt: "Butts Magazine cover: an antique print of a crowd of women marching with pikes and a cannon",
      },
    ],
  },
  "home-closing": {
    ...one,
    page: "home",
    label: "Closing background",
    where: "At the bottom, behind “Book that shoot no one thinks you’ll go through with.”",
    crop: BAND,
    tint: "rgb(20 14 10 / 0.7)",
    backdrop: true,
    sharpWidth: 1400,
    originals: [{ key: "opium-bed", src: opiumBed, focus: [50, 45] }],
  },

  // Packages
  "packages-banner": banner("packages", TEAK),
  "packages-opium-bedroom": {
    ...one,
    page: "packages",
    label: "The Opium Bedroom",
    where: "Under “Change looks, change moods”.",
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [
      {
        key: "opium-bed-stretch",
        src: opiumBedStretch,
        alt: "Madame Kiki Dy in a long cream robe sits on the edge of the carved opium bed, under a glass chandelier",
      },
    ],
  },
  "packages-duchess": {
    ...one,
    page: "packages",
    label: "The Duchess After Dark",
    where: "Under “Change looks, change moods”.",
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [
      {
        key: "vanity",
        src: vanity,
        alt: "Madame Kiki Dy in black lace and red beads, caught in the mirror of an antique vanity",
        focus: [50, 35],
      },
    ],
  },
  "packages-mural": {
    ...one,
    page: "packages",
    label: "The Mid-Century Mural Fever Dream",
    where: "Under “Change looks, change moods”.",
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [
      {
        key: "mural-room",
        src: muralRoom,
        alt: "Madame Kiki Dy sits cross-legged on a table between green leather booths, in front of a mural of Mount Fuji and a woman with a teacup",
        // Keeps both Kiki and the woman in the mural in the upright crop.
        focus: [67, 50],
      },
    ],
  },
  "packages-tiki": {
    ...one,
    page: "packages",
    label: "The Shipwrecked Tiki Bar & Garden",
    where: "Under “Change looks, change moods”.",
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [
      {
        key: "sexton-6",
        src: sexton6,
        alt: "A model in corduroy overalls on the tiki bar beside the pink 1956 Frigidaire, swigging from a giant paint tube",
      },
    ],
  },

  // Book
  "book-banner": banner("book", NAVY, "Behind the title at the top of the page, and on the page people see after paying."),
  "book-opium-bedroom": {
    ...one,
    page: "book",
    label: "The Opium Bedroom",
    where: "Beside the booking form. The caption stays “The Opium Bedroom”.",
    crop: [{ label: "On the website", ratio: 4 / 3 }],
    sharpWidth: 800,
    originals: [
      {
        key: "opium-bedroom",
        src: opiumBedroom,
        alt: "A model in a cream silk robe sits on the carved opium bed, arms raised to the canopy",
      },
    ],
  },

  // Contact
  "contact-banner": banner("contact", OXBLOOD),
  "contact-kiki": {
    ...one,
    page: "contact",
    label: "Madame Kiki Dy",
    where: "Under “Meet the residents”.",
    crop: UPRIGHT,
    sharpWidth: 600,
    originals: [
      {
        key: "kiki",
        src: kiki,
        alt: "Madame Kiki Dy in tie-dye overalls, holding a mannequin arm and a bottle of stout",
        focus: [50, 25],
      },
    ],
  },
  "contact-wesley": {
    ...one,
    page: "contact",
    label: "Wesley",
    where: "Under “Meet the residents”.",
    crop: UPRIGHT,
    sharpWidth: 600,
    originals: [
      { key: "wesley", src: wesley, alt: "Wesley grinning in a kitchen apron, holding up a stacked sandwich" },
    ],
  },

  // Magazine
  "magazine-banner": banner("magazine", NAVY),
  "magazine-covers": {
    page: "magazine",
    label: "Covers",
    where: "Under “Judge a Butt by its cover.” Rows of three look best.",
    min: 1,
    max: 12,
    crop: COVER,
    sharpWidth: 400,
    originals: [
      {
        key: "cover-hussar",
        src: coverHussar,
        alt: "Butts cover: a bawdy antique print of an axe-wielding soldier riding a phallus-shaped horse",
      },
      {
        key: "cover-march",
        src: coverMarch,
        alt: "Butts cover: an antique print of a crowd of women marching with pikes and a cannon",
      },
      {
        key: "cover-pirate",
        src: coverPirate,
        alt: "Butts cover: an antique print of a bare-chested woman pirate firing a pistol, with a ship behind her",
      },
    ],
  },
  "magazine-artifact": {
    page: "magazine",
    label: "An artifact from the archive",
    where: "Beside “What’s a Brain Brothel?” Says “Photo to come” while it’s empty.",
    min: 0,
    max: 1,
    crop: UPRIGHT,
    sharpWidth: 700,
    originals: [],
  },
  "magazine-march": {
    ...one,
    page: "magazine",
    label: "History tours drawing",
    where: "At the bottom, on the mustard background. Drawings on white look best: the white disappears.",
    crop: "whole",
    backdrop: true,
    sharpWidth: 900,
    originals: [{ key: "march", src: march }],
  },

  // Shop and policies
  "shop-banner": banner("shop", OXBLOOD),
  "policies-banner": banner(
    "policies",
    TEAK,
    "Behind the title of the privacy, terms and cancellations pages.",
  ),
} satisfies Record<string, Spot>;

export type SpotId = keyof typeof spots;

export const photoSpots: Record<SpotId, Spot> = spots;

export const spotIds = Object.keys(spots) as SpotId[];

export const isSpotId = (id: unknown): id is SpotId => typeof id === "string" && Object.hasOwn(spots, id);
