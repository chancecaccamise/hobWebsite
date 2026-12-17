import "server-only";
import type Stripe from "stripe";
import { bookingConfig } from "@/config/booking";
import { siteConfig } from "@/config/site";
import { formatBlock, formatDeadline, formatShortDay, zoneName } from "@/lib/booking-time";
import { stripe } from "@/lib/stripe";

// Booking invoices in Stripe. Only talks to Stripe; src/lib/bookings.ts
// decides when to send, cancel or record one and updates the booking.

export type InvoiceDetails = {
  bookingId: string;
  packageName: string;
  startsAt: string;
  endsAt: string;
  name: string;
  email: string;
  phone: string | null;
  amountCents: number;
  dueAt: Date;
  /** An optional note to the customer, shown on the invoice. */
  message: string | null;
};

export type CreatedInvoice = { id: string; number: string | null; url: string };

/** One Stripe customer per email address, so their invoices stay together. */
async function customerFor({ name, email, phone }: Pick<InvoiceDetails, "name" | "email" | "phone">) {
  const details = { name, ...(phone && { phone }) };
  const { data } = await stripe().customers.list({ email, limit: 1 });
  if (data[0]) return (await stripe().customers.update(data[0].id, details)).id;
  return (await stripe().customers.create({ email, ...details })).id;
}

/** Creates an invoice that's ready to pay. Doesn't email it: see emailInvoice. */
export async function createInvoice(details: InvoiceDetails): Promise<CreatedInvoice> {
  const day = formatShortDay(details.startsAt);
  const time = `${formatBlock(details.startsAt, details.endsAt)} ${zoneName(details.startsAt)}`;
  const payBy = formatDeadline(details.dueAt);

  const customer = await customerFor(details);
  const draft = await stripe().invoices.create({
    customer,
    collection_method: "send_invoice",
    // The website sends, chases and cancels it, not Stripe's own schedule.
    auto_advance: false,
    currency: bookingConfig.currency,
    due_date: Math.floor(details.dueAt.getTime() / 1000),
    // Not bank transfers: they can take days, longer than the time is held.
    // (Stripe's Link wallet, on by default, adds its own ways to pay.)
    payment_settings: { payment_method_types: ["card"] },
    custom_fields: [
      { name: "Booking", value: day },
      { name: "Time", value: time },
      // Stripe only shows the due date, not the time of day.
      { name: "Pay by", value: payBy },
    ],
    description: [
      details.message,
      `We're holding your time until ${payBy}. Pay by then and it's yours; after that it goes back on the calendar.`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    footer: `House rules and terms: ${siteConfig.url}/terms\nCancellations and refunds: ${siteConfig.url}/cancellations`,
    // The message is kept so the email can repeat it.
    metadata: { booking_id: details.bookingId, ...(details.message && { message: details.message }) },
  });

  try {
    await stripe().invoiceItems.create({
      customer,
      invoice: draft.id,
      amount: details.amountCents,
      currency: bookingConfig.currency,
      description: `${details.packageName} (${day}, ${time})`,
    });
    const invoice = await stripe().invoices.finalizeInvoice(draft.id, { auto_advance: false });
    if (!invoice.hosted_invoice_url) throw new Error("Stripe returned an invoice without a payment page.");
    return { id: invoice.id, number: invoice.number, url: invoice.hosted_invoice_url };
  } catch (err) {
    await closeInvoice(draft.id).catch((closeErr) =>
      console.error("Couldn't remove an unfinished invoice", draft.id, closeErr),
    );
    throw err;
  }
}

/** What the website's own invoice email needs from Stripe. */
export async function getInvoiceForEmail(invoiceId: string): Promise<{
  paid: boolean;
  message: string | null;
  pdf: Buffer | null;
}> {
  const invoice = await stripe().invoices.retrieve(invoiceId);
  let pdf: Buffer | null = null;
  try {
    if (!invoice.invoice_pdf) throw new Error("Stripe hasn't made a PDF.");
    const response = await fetch(invoice.invoice_pdf, { signal: AbortSignal.timeout(15_000) });
    const file = Buffer.from(await response.arrayBuffer());
    if (!response.ok || !file.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
      throw new Error(`Stripe answered ${response.status} without a PDF.`);
    }
    pdf = file;
  } catch (err) {
    // The email still links to the invoice, so send it without the file.
    console.error("Couldn't fetch an invoice's PDF", invoiceId, err);
  }
  return { paid: invoice.status === "paid", message: invoice.metadata?.message ?? null, pdf };
}

/**
 * Stripe emails the customer the invoice, with a link to pay. Only used while
 * the website's own email isn't set up, and does nothing for test invoices.
 */
export async function emailInvoiceFromStripe(invoiceId: string) {
  await stripe().invoices.sendInvoice(invoiceId);
}

/**
 * Makes sure an invoice can't be paid any more. Returns "paid" if it already
 * has been, in which case the booking should be confirmed instead.
 */
export async function closeInvoice(invoiceId: string): Promise<"closed" | "paid"> {
  const invoice = await stripe().invoices.retrieve(invoiceId);
  if (invoice.status === "paid") return "paid";
  if (invoice.status === "void") return "closed";
  if (invoice.status === "draft") {
    await stripe().invoices.del(invoiceId);
    return "closed";
  }
  try {
    await stripe().invoices.voidInvoice(invoiceId);
    return "closed";
  } catch (err) {
    // Paid in the moment between checking and cancelling.
    if ((await stripe().invoices.retrieve(invoiceId)).status === "paid") return "paid";
    throw err;
  }
}

/** Marks an invoice as paid some other way, e.g. cash. Stripe charges nothing. */
export async function markInvoicePaidElsewhere(invoiceId: string) {
  const invoice = await stripe().invoices.retrieve(invoiceId);
  if (invoice.status !== "paid") await stripe().invoices.pay(invoiceId, { paid_out_of_band: true });
}

export type InvoicePaid = { bookingId: string | null; paidAt: Date; paymentIntentId: string | null };

/** How an invoice was paid, or null if it hasn't been. */
export async function getInvoicePayment(invoiceId: string): Promise<InvoicePaid | null> {
  const invoice = await stripe().invoices.retrieve(invoiceId, { expand: ["payments"] });
  if (invoice.status !== "paid") return null;
  const intent = invoice.payments?.data.find((p) => p.status === "paid" && p.payment.type === "payment_intent")
    ?.payment.payment_intent as string | Stripe.PaymentIntent | undefined;
  const paidAt = invoice.status_transitions.paid_at;
  return {
    bookingId: invoice.metadata?.booking_id ?? null,
    paidAt: paidAt ? new Date(paidAt * 1000) : new Date(),
    // Empty when it was marked as paid some other way.
    paymentIntentId: typeof intent === "string" ? intent : (intent?.id ?? null),
  };
}
