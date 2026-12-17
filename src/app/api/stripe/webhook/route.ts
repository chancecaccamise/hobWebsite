import type Stripe from "stripe";
import { confirmCheckoutSession, confirmInvoicePayment, releaseCheckoutSession } from "@/lib/bookings";
import { stripe } from "@/lib/stripe";

/**
 * Stripe webhook. Point an endpoint at https://<your-domain>/api/stripe/webhook
 * with these events: invoice.paid, checkout.session.completed,
 * checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
 * checkout.session.expired. Its signing secret goes in STRIPE_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch (err) {
    console.error("Rejected Stripe webhook", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "invoice.paid":
        await confirmInvoicePayment(event.data.object.id);
        break;
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await confirmCheckoutSession(event.data.object.id);
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed":
        await releaseCheckoutSession(event.data.object.id);
        break;
    }
  } catch (err) {
    // A 500 makes Stripe retry later.
    console.error(`Failed to handle Stripe ${event.type}`, err);
    return new Response("Handler failed", { status: 500 });
  }

  return Response.json({ received: true });
}
