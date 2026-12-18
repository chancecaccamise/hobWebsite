import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { findPackage, formatPrice } from "@/config/packages";
import { siteConfig } from "@/config/site";
import { formatBlock, formatDay, formatShortDay, formatTime, zoneName } from "@/lib/booking-time";
import type { Email, EmailAttachment } from "@/lib/email";

// The emails customers get about their booking. Email apps ignore most modern
// CSS, so the layout is tables with inline styles. See
// them in mockups/.

export type InvoiceEmailKind =
  /** The first invoice, which tells them they're approved. */
  | "approved"
  /** Replaces an earlier invoice: a new time, price or deadline. */
  | "replaced"
  /** The same invoice again. */
  | "reminder";

export type InvoiceEmailDetails = {
  kind: InvoiceEmailKind;
  name: string;
  email: string;
  packageSlug: string;
  packageName: string;
  startsAt: string;
  endsAt: string;
  amountCents: number;
  paymentDueAt: string;
  /** Stripe's page where they pay. */
  invoiceUrl: string;
  invoiceNumber: string | null;
  /** An optional note from us. */
  message: string | null;
  /** Null if Stripe's PDF couldn't be fetched; the email leaves it out. */
  pdf: Buffer | null;
};

const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const INK = "#1c140d";
const SOFT = "#5a4836";
const PAPER = "#f3ecdf";
const CARD = "#fffaf1";
const RULE = "#ddd0ba";
const OXBLOOD = "#6b1d22";
const ON_INK = "#cfc3b0";

/** The house rules in short. The full wording is in src/config/house-rules.ts. */
const RULES = [
  {
    title: "It’s a private home",
    text: "Daytime productions only. No overnight stays, events or public walk‑ins.",
  },
  {
    title: "Handle with care",
    text: "Our antiques can’t be replaced. Ask before you move furniture or bring in rigging. You’re responsible for any damage beyond normal wear and tear.",
  },
  {
    title: "Keep it on the property",
    text: "Street parking, gear on the sidewalk or amplified sound outside needs our approval in advance and a City of Savannah Film Permit.",
  },
  {
    title: "Commercial shoots need insurance",
    text: "Brand, commercial and film shoots must send us a Certificate of Insurance before load‑in. Smaller shoots may qualify for a waiver and a refundable deposit instead.",
  },
];

/** Makes text typed by a person safe to put in HTML. */
function escape(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** The big photo at the top of each email. */
const PHOTOS = {
  "opium-bed": "The carved opium bed at the House of Butts",
  "opium-bed-room": "The opium bedroom at the House of Butts, ready and waiting",
};
type PhotoName = keyof typeof PHOTOS;

/** The pictures travel with the email, so they show wherever it's opened. */
async function pictures(photo: PhotoName): Promise<EmailAttachment[]> {
  const folder = path.join(process.cwd(), "src/assets/email");
  const files = [
    { filename: "logo.png", contentType: "image/png", contentId: "logo" },
    { filename: `${photo}.jpg`, contentType: "image/jpeg", contentId: photo },
    { filename: "heart.png", contentType: "image/png", contentId: "heart" },
  ];
  try {
    return await Promise.all(
      files.map(async (file) => ({ ...file, content: await readFile(path.join(folder, file.filename)) })),
    );
  } catch (err) {
    // Still worth sending: the email apps show each picture's description.
    console.error("Couldn't read the email pictures", err);
    return [];
  }
}

type Block = { title: string; text: string };

type Layout = {
  subject: string;
  /** What the inbox shows after the subject. */
  preview: string;
  photo: PhotoName;
  title: string;
  /** The opening line, with the part that matters most in bold. */
  intro: { before: string; bold: string; after: string };
  /** More opening text, after the intro. */
  more?: string;
  /** A message typed for this customer. */
  message?: string | null;
  booking: [label: string, value: string][];
  button?: { text: string; href: string; caption: string };
  steps: Block[];
  panel: { title: string; items: Block[] };
  closing: string;
  signOff: string;
};

/**
 * Lays out an email, as HTML and as plain text. Only the customer's own words
 * (`message`, `booking` and their name) are made safe here; the rest is ours.
 */
function layOut(email: Layout): Pick<Email, "subject" | "html" | "text"> {
  const { subject, title, intro, more, message, booking, button, steps, panel, closing, signOff } = email;

  const paragraph = (html: string, style = "") =>
    `<p style="margin:0 0 18px;font:16px/25px ${SANS};color:${SOFT};${style}">${html}</p>`;
  const heading = (text: string) =>
    `<h2 style="margin:0 0 14px;font:normal 24px/30px ${SERIF};color:${INK}">${text}</h2>`;
  const link = (href: string, text: string, color = OXBLOOD) =>
    `<a href="${escape(href)}" style="color:${color};text-decoration:underline">${text}</a>`;
  const table = `role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(subject)}</title>
<style>
@media (max-width:520px) {
  .outer { padding: 0 !important; }
  .pad { padding-left: 22px !important; padding-right: 22px !important; }
  .rules { padding-left: 20px !important; padding-right: 20px !important; }
  h1 { font-size: 32px !important; line-height: 38px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden">${escape(email.preview)}</div>
<table ${table} style="background:${PAPER}"><tr><td align="center" class="outer" style="padding:28px 12px">
<table ${table} style="max-width:600px;background:${CARD}">
<tr><td align="center" bgcolor="${INK}" style="background:${INK};padding:28px 24px"><img src="cid:logo" width="190" alt="House of Butts" style="display:block;width:190px;height:auto;border:0;color:#ffffff;font:24px/30px ${SERIF}"></td></tr>
<tr><td><img src="cid:${email.photo}" width="600" alt="${PHOTOS[email.photo]}" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td class="pad" style="padding:36px 40px 0">
<h1 style="margin:0 0 16px;font:normal 36px/42px ${SERIF};color:${INK}">${title}</h1>
${paragraph(`${escape(intro.before)}<strong style="color:${INK}">${intro.bold}</strong>${intro.after}`)}
${more ? paragraph(more) : ""}
${message ? paragraph(escape(message).replace(/\r?\n/g, "<br>"), `border-left:3px solid ${OXBLOOD};padding-left:16px`) : ""}
<table ${table} style="border-top:1px solid ${RULE};margin:26px 0">
${booking
  .map(
    ([label, value]) =>
      `<tr><td width="92" style="border-bottom:1px solid ${RULE};padding:12px 0;font:14px/22px ${SANS};color:${SOFT};vertical-align:top">${label}</td><td style="border-bottom:1px solid ${RULE};padding:12px 0;font:16px/22px ${SANS};color:${INK};vertical-align:top">${label === "Package" || value.startsWith("$") ? `<strong>${escape(value)}</strong>` : escape(value)}</td></tr>`,
  )
  .join("\n")}
</table>
${
  button
    ? `<table ${table}><tr><td align="center" bgcolor="${OXBLOOD}" style="background:${OXBLOOD};border-radius:4px"><a href="${escape(button.href)}" style="display:block;padding:17px 24px;font:bold 17px/22px ${SANS};color:#ffffff;text-decoration:none">${button.text}</a></td></tr></table>
<p style="margin:14px 0 0;font:14px/21px ${SANS};color:${SOFT};text-align:center">${button.caption}</p>`
    : ""
}
</td></tr>
<tr><td class="pad" style="padding:40px 40px 0">
${heading("What happens next")}
<table ${table}>
${steps
  .map(
    (step, i) =>
      `<tr><td width="40" style="vertical-align:top;padding:0 0 18px;font:normal 26px/28px ${SERIF};color:${OXBLOOD}">${i + 1}</td><td style="vertical-align:top;padding:0 0 18px;font:15px/23px ${SANS};color:${SOFT}"><strong style="color:${INK}">${step.title}</strong><br>${step.text}</td></tr>`,
  )
  .join("\n")}
</table>
</td></tr>
<tr><td class="pad" style="padding:22px 40px 0">
<table ${table} style="background:${PAPER}"><tr><td class="rules" style="padding:26px 28px 14px">
${heading(panel.title)}
${panel.items.map(
  (rule) =>
    `<p style="margin:0 0 14px;font:15px/23px ${SANS};color:${SOFT}"><strong style="color:${INK}">${rule.title}</strong><br>${rule.text}</p>`,
).join("\n")}
<p style="margin:0 0 14px;font:15px/23px ${SANS}">${link(`${siteConfig.url}/terms`, "Read the full house rules")}</p>
</td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:30px 40px 40px">
${paragraph(closing)}
<p style="margin:0;font:normal 20px/28px ${SERIF};color:${INK}">${signOff}<br>Madame Kiki Dy</p>
</td></tr>
<tr><td align="center" bgcolor="${INK}" style="background:${INK};padding:28px 24px;font:13px/21px ${SANS};color:${ON_INK}">
<img src="cid:heart" width="20" alt="" style="display:block;width:20px;height:auto;margin:0 auto 14px;border:0">
House of Butts<br>Savannah, Georgia<br><br>
${link(`${siteConfig.url}/cancellations`, "Cancellations and refunds", ON_INK)} &nbsp;&nbsp; ${link(`${siteConfig.url}/privacy`, "Privacy", ON_INK)}
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

  const text = [
    title,
    `${intro.before}${intro.bold}${intro.after}`,
    more,
    message,
    booking.map(([label, value]) => `${label}: ${value}`).join("\n"),
    button && `${button.text}: ${button.href}\n${button.caption}`,
    ["WHAT HAPPENS NEXT", ...steps.map((step, i) => `${i + 1}. ${step.title}. ${step.text}`)].join("\n"),
    [
      panel.title.toUpperCase(),
      ...panel.items.map((rule) => `- ${rule.title}. ${rule.text}`),
      `Read the full house rules: ${siteConfig.url}/terms`,
    ].join("\n"),
    closing,
    `${signOff}\nMadame Kiki Dy`,
    `House of Butts, Savannah, Georgia\nCancellations and refunds: ${siteConfig.url}/cancellations\nPrivacy: ${siteConfig.url}/privacy`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject, html, text };
}

/** The invoice email: how to pay, what they booked and the house rules. */
export async function invoiceEmail(details: InvoiceEmailDetails): Promise<Email> {
  const { kind, pdf, invoiceUrl, startsAt, endsAt, paymentDueAt, message } = details;
  const firstName = details.name.trim().split(/\s+/)[0];
  const price = formatPrice(details.amountCents / 100);
  const time = `${formatBlock(startsAt, endsAt)} ${zoneName(startsAt)}`;
  const deadline = `${formatDay(paymentDueAt)} at ${formatTime(paymentDueAt)} ${zoneName(paymentDueAt)}`;
  const shortDeadline = formatShortDay(paymentDueAt).replace(/, \d{4}$/, "");

  const { subject, title, before, after } = {
    approved: {
      subject: `You’re approved! Pay by ${shortDeadline} to keep your time`,
      title: "The house says yes.",
      before: "your booking is approved and we’re holding your time. Pay your invoice by ",
      after: " to keep it.",
    },
    replaced: {
      subject: `Your new invoice: pay by ${shortDeadline} to keep your time`,
      title: "Here’s your new invoice.",
      before: "this replaces the last invoice we sent you, which can’t be paid any more. Check the details below, then pay by ",
      after: " to keep your time.",
    },
    reminder: {
      subject: `Don’t lose your time: pay by ${shortDeadline}`,
      title: "We’re still holding your time.",
      before: "your booking is approved, but your invoice isn’t paid yet. Pay by ",
      after: " to keep your time.",
    },
  }[kind];

  const paying = `You’ll pay by card through Stripe.${pdf ? " Your invoice is also attached as a PDF." : ""}`;
  const booking: Layout["booking"] = [
    ["Package", details.packageName],
    ["Date", formatDay(startsAt)],
    ["Time", time],
    ["Total", price],
  ];
  const bring = findPackage(details.packageSlug)?.bring;
  const steps = [
    {
      title: "Pay your invoice",
      text: "If it isn’t paid by the deadline, your time goes back on the calendar and you won’t owe anything.",
    },
    { title: "Sign your contract and waiver", text: "We’ll send them to you separately." },
    {
      title: "Come make something",
      text: `${bring ? `${bring} ` : ""}There’s off‑street parking for up to four vehicles.`,
    },
  ];

  const email = layOut({
    subject,
    preview: `${details.packageName}, ${formatShortDay(startsAt)}, ${time}. ${price}.`,
    photo: "opium-bed",
    title,
    intro: { before: `Hi ${firstName}, ${before}`, bold: deadline, after },
    message,
    booking,
    button: { text: `Pay ${price}`, href: invoiceUrl, caption: paying },
    steps,
    panel: { title: "House rules", items: RULES },
    closing: "Need a different time, or have a question? Just reply to this email.",
    signOff: "See you soon,",
  });

  return {
    to: details.email,
    ...email,
    attachments: [
      ...(pdf
        ? [
            {
              filename: `House of Butts invoice${details.invoiceNumber ? ` ${details.invoiceNumber}` : ""}.pdf`,
              content: pdf,
              contentType: "application/pdf",
            },
          ]
        : []),
      ...(await pictures("opium-bed")),
    ],
  };
}

export type ConfirmationEmailDetails = Pick<
  InvoiceEmailDetails,
  "name" | "email" | "packageName" | "startsAt" | "endsAt"
> & {
  /** Null if it was paid without a set price. */
  amountCents: number | null;
  /** Stripe's page, which shows the invoice as paid. Null if there wasn't one. */
  invoiceUrl: string | null;
};

/** How to get ready. From the house's rental agreement and guest waiver. */
const GETTING_READY: Block[] = [
  {
    title: "Skip the spray tan",
    text: "Please don’t use spray tan, self\u2011tanner or bronzer in the 48 hours before your shoot. It stains the antique bed and its fabrics.",
  },
  {
    title: "Leave the oil and glitter at home",
    text: "Body oil, shimmer and loose glitter can’t go near the opium bed. Neither can food, drinks, candles or smoke machines.",
  },
  {
    title: "Bring clean socks",
    text: "Shoes stay off the opium bed, and it holds two people at a time.",
  },
  {
    title: "Bring photo ID",
    text: "Everyone who comes has to be 18 or older.",
  },
];

/** The email once they've paid: thank you, and what to do before the day. */
export async function confirmationEmail(details: ConfirmationEmailDetails): Promise<Email> {
  const { startsAt, endsAt, amountCents, invoiceUrl } = details;
  const firstName = details.name.trim().split(/\s+/)[0];
  const time = `${formatBlock(startsAt, endsAt)} ${zoneName(startsAt)}`;
  const shortDay = formatShortDay(startsAt).replace(/, \d{4}$/, "");

  const email = layOut({
    subject: `You’re booked! See you ${shortDay}`,
    preview: `Thank you, ${firstName}. Here’s what to do before the day.`,
    photo: "opium-bed-room",
    title: "It’s official. You’re booked.",
    intro: {
      before: `Hi ${firstName}, thank you. Your payment came through, and the house is yours on `,
      bold: formatDay(startsAt),
      after: ".",
    },
    more: "This old place means a lot to us, and we’re honored you picked it. We can’t wait to see what you make here.",
    booking: [
      ["Package", details.packageName],
      ["Date", formatDay(startsAt)],
      ["Time", time],
      ...(amountCents === null ? [] : [["Paid", formatPrice(amountCents / 100)] as [string, string]]),
    ],
    button: invoiceUrl
      ? { text: "View your paid invoice", href: invoiceUrl, caption: "Keep it for your records." }
      : undefined,
    steps: [
      {
        title: "Sign your contract and waiver",
        text: "If you haven’t signed your contract yet, we’ll send it to you separately. Everyone coming with you signs a waiver too, before they come in.",
      },
      {
        title: "Tell us who’s coming",
        text: "Reply with your final headcount and anything big you’re bringing, like lights, props or furniture.",
      },
      {
        title: "Send your insurance, if it’s a commercial shoot",
        text: "Brand, commercial and film shoots need to send us a Certificate of Insurance before load\u2011in. Reply with it attached.",
      },
      {
        title: "Watch for the address",
        text: `We’ll send it with arrival details before your day. The house is yours from ${formatTime(startsAt)} to ${formatTime(endsAt)}, including setting up and packing up. There’s off\u2011street parking for up to four vehicles.`,
      },
    ],
    panel: { title: "Getting ready", items: GETTING_READY },
    closing: "Questions, or a change of plans? Just reply to this email.",
    signOff: "With gratitude,",
  });

  return { to: details.email, ...email, attachments: await pictures("opium-bed-room") };
}
