"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { payOnline } from "@/config/booking";
import { bookingPriceCents, findPackage } from "@/config/packages";
import { checkStart } from "@/lib/booking-time";
import { createCheckout, requestBooking } from "@/lib/bookings";
import { addContactSubmission } from "@/lib/contact";
import { allowForm, hasTooManyBookings } from "@/lib/form-limits";
import { sendContactToFormspree } from "@/lib/formspree";
import { stripeConfigured } from "@/lib/stripe";
import { addSubscriber } from "@/lib/subscribers";

export type SubscribeState = {
  status: "idle" | "success" | "error";
  message: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribe(
  _prev: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  // Honeypot: real users never see or fill this field.
  if (formData.get("company")) {
    return { status: "success", message: "Thanks! You're on the list." };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  if (!(await allowForm("newsletter"))) {
    return { status: "error", message: "That's a lot of signups. Please try again in an hour." };
  }

  try {
    const added = await addSubscriber(email);
    return {
      status: "success",
      message: added
        ? "Thanks! You're on the list."
        : "You're already on the list — we'll be in touch!",
    };
  } catch (error) {
    console.error("Failed to save subscriber", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
}

export type ContactFields = {
  name: string;
  email: string;
  phone: string;
  message: string;
  inquiryType: string;
};

export type ContactState = {
  status: "idle" | "success" | "error";
  message: string;
  // Echoed back on errors so the form can keep what was typed.
  fields?: ContactFields;
};

// Digits plus common separators, e.g. "+1 (555) 123-4567".
const PHONE_PATTERN = /^\+?[\d\s().-]{7,25}$/;

// Expects fields named name, email, phone (optional) and message. Optional
// subject and inquiryType fields are saved too when the form sends them.
export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  if (formData.get("company")) {
    return { status: "success", message: "Thanks for the note! We'll be in touch soon." };
  }

  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const fields: ContactFields = {
    name: field("name"),
    email: field("email").toLowerCase(),
    phone: field("phone"),
    message: field("message"),
    inquiryType: field("inquiryType"),
  };
  const subject = field("subject");
  const { inquiryType } = fields;
  const fail = (message: string): ContactState => ({ status: "error", message, fields });

  if (!fields.name) return fail("Please tell us your name.");
  if (fields.name.length > 200) return fail("Please shorten your name.");
  if (!EMAIL_PATTERN.test(fields.email) || fields.email.length > 254) {
    return fail("Please enter a valid email address.");
  }
  if (fields.phone && !PHONE_PATTERN.test(fields.phone)) {
    return fail("Please enter a valid phone number, or leave it blank.");
  }
  if (!fields.message) return fail("Please write a message.");
  if (fields.message.length > 5000) {
    return fail("Please keep your message under 5,000 characters.");
  }
  if (subject.length > 200 || inquiryType.length > 100) {
    return fail("Something went wrong. Please try again.");
  }

  if (!(await allowForm("contact"))) {
    return fail("You've sent a few messages already. Please give us a chance to reply, or try again in an hour.");
  }

  const submission = {
    name: fields.name,
    email: fields.email,
    phone: fields.phone || null,
    subject: subject || null,
    message: fields.message,
    inquiryType: inquiryType || null,
  };

  // Save to the admin inbox and email the owner via Formspree in parallel.
  // Either one landing means the message reached us, so only fail if both do.
  const [saved, emailed] = await Promise.allSettled([
    addContactSubmission(submission),
    sendContactToFormspree(submission),
  ]);
  if (saved.status === "rejected") {
    console.error("Failed to save contact submission", saved.reason);
  }
  if (emailed.status === "rejected") {
    console.error("Failed to send contact submission to Formspree", emailed.reason);
  }
  if (saved.status === "rejected" && emailed.status === "rejected") {
    return fail("Something went wrong. Please try again.");
  }
  return { status: "success", message: "Thanks for the note! We'll be in touch soon." };
}

// ---------------------------------------------------------------------------
// Bookings (website /book page)
//
// The customer picks a package and an open time. This action checks
// everything again on the server, then, depending on bookingConfig.mode:
// - "request": saves a request that holds the time until an admin approves
//   or declines it; contracts and invoicing are handled personally, or
// - "payOnline": holds the slot and sends the customer to Stripe Checkout;
//   the booking is confirmed once Stripe reports the payment.
// See src/lib/bookings.ts.
// ---------------------------------------------------------------------------

export type BookingFields = {
  package: string;
  /** For packages with a choice of add-on. */
  addOn: string;
  startsAt: string;
  shootType: string;
  groupSize: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
};

export type BookedSummary = {
  packageName: string;
  startsAt: string;
  endsAt: string;
  email: string;
  amountCents: number | null;
};

export type BookingState = {
  status: "idle" | "error" | "success";
  message: string;
  fields?: BookingFields;
  /** The field the error is about, so the form can return to that step. */
  field?: keyof BookingFields;
  /** Set when the chosen time was taken, so the calendar reloads. */
  slotTaken?: boolean;
  /** The request made, in request mode. */
  booked?: BookedSummary;
};

export async function submitBooking(
  _prev: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const fields: BookingFields = {
    package: field("package"),
    addOn: field("addOn"),
    startsAt: field("startsAt"),
    shootType: field("shootType"),
    groupSize: field("groupSize"),
    name: field("name"),
    email: field("email").toLowerCase(),
    phone: field("phone"),
    notes: field("notes"),
  };
  const fail = (message: string, field?: keyof BookingFields, slotTaken = false): BookingState => ({
    status: "error",
    message,
    fields,
    field,
    slotTaken,
  });

  // Honeypot: bots fill the hidden field; people never see it.
  if (formData.get("company")) return fail("Something went wrong. Please try again.");

  const chosen = findPackage(fields.package);
  if (!chosen?.bookOnline) return fail("Please choose a package.", "package");
  const addOn = chosen.addOns?.find((a) => a === fields.addOn);
  if (chosen.addOns && !addOn) return fail(`Please pick your add-on for ${chosen.name}.`, "addOn");
  const amountCents = bookingPriceCents(chosen);
  if (payOnline && !amountCents) {
    return fail(
      `${chosen.name} can't be booked online yet. Pick another package, or tell us your idea and we'll set it up.`,
      "package",
    );
  }

  const startsAt = new Date(fields.startsAt);
  const endsAt = checkStart(startsAt);
  if (!endsAt) return fail("Please pick a time from the calendar.", "startsAt");

  if (fields.shootType.length > 100) return fail("Please choose a shoot type.", "shootType");
  if (fields.groupSize.length > 50) return fail("Please shorten the group size.", "groupSize");
  if (!fields.name) return fail("Please tell us your name.", "name");
  if (fields.name.length > 200) return fail("Please shorten your name.", "name");
  if (!EMAIL_PATTERN.test(fields.email) || fields.email.length > 254) {
    return fail("Please enter a valid email address.", "email");
  }
  if (fields.phone && !PHONE_PATTERN.test(fields.phone)) {
    return fail("Please enter a valid phone number, or leave it blank.", "phone");
  }
  if (fields.notes.length > 5000) {
    return fail("Please keep your notes under 5,000 characters.", "notes");
  }

  if (await hasTooManyBookings(fields.email)) {
    return fail("You already have a few requests with us. We'll get back to you on those first.");
  }
  if (!(await allowForm("booking"))) {
    return fail("You've sent a few requests today already. Please try again tomorrow, or send us a message.");
  }

  const booking = {
    packageSlug: chosen.slug,
    // The add-on is part of the name, so it shows everywhere the booking does.
    packageName: addOn ? `${chosen.name} + ${addOn}` : chosen.name,
    startsAt,
    endsAt,
    name: fields.name,
    email: fields.email,
    phone: fields.phone || null,
    shootType: fields.shootType || null,
    groupSize: fields.groupSize || null,
    notes: fields.notes || null,
    amountCents,
  };
  const taken = () => fail("Someone just booked that time. Please pick another one.", "startsAt", true);

  if (!payOnline) {
    try {
      const booked = await requestBooking(booking);
      if (!booked) return taken();
      return {
        status: "success",
        message: "",
        booked: {
          packageName: booked.packageName,
          startsAt: booked.startsAt,
          endsAt: booked.endsAt,
          email: booked.email,
          amountCents: booked.amountCents,
        },
      };
    } catch (err) {
      console.error("Failed to save booking request", err);
      return fail("We couldn't send your request just now. Please try again in a moment.");
    }
  }

  if (!stripeConfigured() || !amountCents) {
    console.error("Booking checkout is not configured: set STRIPE_SECRET_KEY and SUPABASE_SECRET_KEY.");
    return fail("Online booking isn't switched on yet. Please try again soon, or tell us your idea.");
  }

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
  const origin = requestHeaders.get("origin") ?? `${proto}://${host}`;

  let checkoutUrl: string | null;
  try {
    checkoutUrl = await createCheckout({ ...booking, amountCents }, chosen, origin);
  } catch (err) {
    console.error("Failed to start booking checkout", err);
    return fail("We couldn't open checkout. Please try again in a moment.");
  }

  if (!checkoutUrl) return taken();
  redirect(checkoutUrl);
}
