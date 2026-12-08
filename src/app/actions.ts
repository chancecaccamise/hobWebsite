"use server";

import { findPackage } from "@/config/packages";
import { addContactSubmission } from "@/lib/contact";
import { sendContactToFormspree } from "@/lib/formspree";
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
// Booking requests (website /book page)
//
// Until Stripe and the bookings dashboard are built, a request is delivered
// like a contact message: saved to the admin inbox and emailed via Formspree,
// with the package in the subject and inquiryType "booking".
// ---------------------------------------------------------------------------

export type BookingFields = {
  package: string;
  shootType: string;
  date: string;
  altDate: string;
  groupSize: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
};

export type BookingState = {
  status: "idle" | "success" | "error";
  message: string;
  fields?: BookingFields;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function requestBooking(
  _prev: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const success: BookingState = {
    status: "success",
    message:
      "Your request is in. We'll check the calendar and get back to you personally to confirm the date and rate.",
  };
  if (formData.get("company")) return success;

  const field = (name: string) => String(formData.get(name) ?? "").trim();
  const fields: BookingFields = {
    package: field("package"),
    shootType: field("shootType"),
    date: field("date"),
    altDate: field("altDate"),
    groupSize: field("groupSize"),
    name: field("name"),
    email: field("email").toLowerCase(),
    phone: field("phone"),
    notes: field("notes"),
  };
  const fail = (message: string): BookingState => ({ status: "error", message, fields });

  const chosen = findPackage(fields.package);
  if (!chosen) return fail("Please choose a package.");
  if (fields.shootType.length > 100) return fail("Please choose a shoot type.");
  if (!DATE_PATTERN.test(fields.date)) return fail("Please pick a preferred date.");
  if (fields.altDate && !DATE_PATTERN.test(fields.altDate)) {
    return fail("Please pick a valid backup date, or leave it blank.");
  }
  if (fields.groupSize.length > 50) return fail("Please shorten the group size.");
  if (!fields.name) return fail("Please tell us your name.");
  if (fields.name.length > 200) return fail("Please shorten your name.");
  if (!EMAIL_PATTERN.test(fields.email) || fields.email.length > 254) {
    return fail("Please enter a valid email address.");
  }
  if (fields.phone && !PHONE_PATTERN.test(fields.phone)) {
    return fail("Please enter a valid phone number, or leave it blank.");
  }
  if (fields.notes.length > 5000) return fail("Please keep your notes under 5,000 characters.");

  const message = [
    `Package: ${chosen.name} (${chosen.title})`,
    `Shoot type: ${fields.shootType || "Not specified"}`,
    `Preferred date: ${fields.date}`,
    `Backup date: ${fields.altDate || "None"}`,
    `Group size: ${fields.groupSize || "Not specified"}`,
    "",
    fields.notes || "(No notes)",
  ].join("\n");

  const submission = {
    name: fields.name,
    email: fields.email,
    phone: fields.phone || null,
    subject: `Booking request: ${chosen.name}, ${fields.date}`,
    message,
    inquiryType: "booking",
  };

  const [saved, emailed] = await Promise.allSettled([
    addContactSubmission(submission),
    sendContactToFormspree(submission),
  ]);
  if (saved.status === "rejected") {
    console.error("Failed to save booking request", saved.reason);
  }
  if (emailed.status === "rejected") {
    console.error("Failed to send booking request to Formspree", emailed.reason);
  }
  if (saved.status === "rejected" && emailed.status === "rejected") {
    return fail("Something went wrong. Please try again.");
  }
  return success;
}
