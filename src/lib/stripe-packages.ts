import "server-only";
import Stripe from "stripe";
import { bookingConfig } from "@/config/booking";
import { bookingPriceCents, type ShootPackage } from "@/config/packages";
import { stripe } from "@/lib/stripe";

// The same ids in test mode and live mode, e.g. hob_crescent-moon.
const productId = (pkg: ShootPackage) => `hob_${pkg.slug}`;
const lookupKey = (pkg: ShootPackage) => `package_${pkg.slug}`;

function productDetails(pkg: ShootPackage) {
  const listed = pkg.addOns?.join(" / ") ?? pkg.includes.join(", ");
  return {
    name: pkg.name,
    description: [pkg.description, listed].filter(Boolean).join(" "),
    metadata: {
      hob_kind: "booking_package",
      hob_slug: pkg.slug,
      block_hours: String(bookingConfig.blockHours),
    },
  };
}

/**
 * The Stripe price to charge for a package. Prices are set in
 * src/config/packages.ts; this finds the matching one in Stripe, and creates
 * the product or a new price if it's missing or the amount has changed. So
 * test mode and live mode both always charge what the website shows.
 */
export async function stripePriceFor(pkg: ShootPackage): Promise<string> {
  const amount = bookingPriceCents(pkg);
  if (!amount) throw new Error(`${pkg.name} has no price.`);

  const { data } = await stripe().prices.list({ lookup_keys: [lookupKey(pkg)], active: true, limit: 1 });
  const current = data[0];
  if (current && current.unit_amount === amount && current.currency === bookingConfig.currency) return current.id;

  const id = productId(pkg);
  try {
    await stripe().products.create({ id, ...productDetails(pkg) });
  } catch (err) {
    if (!(err instanceof Stripe.errors.StripeError && err.code === "resource_already_exists")) throw err;
    await stripe().products.update(id, { active: true, ...productDetails(pkg) });
  }
  const price = await stripe().prices.create({
    product: id,
    currency: bookingConfig.currency,
    unit_amount: amount,
    lookup_key: lookupKey(pkg),
    // Takes the key over from the old price, which stays on past payments.
    transfer_lookup_key: true,
  });
  await stripe().products.update(id, { default_price: price.id });
  return price.id;
}
