# House of Butts

Boudoir studio website built with [Next.js](https://nextjs.org) (App Router, TypeScript), with Supabase for signups, messages, bookings and the admin dashboard, and Stripe for payments.

## Website

The site lives in [`src/app/(site)/`](src/app/(site)/), sharing a header and footer:

| Route | Page |
| --- | --- |
| `/` | Home: hero, intro, the four shoot types, photographers, packages, Butts Magazine teaser |
| `/packages` | Choose Your Butt-Venture: every package plus the spaces |
| `/book` | Book and pay: package, an open time on the calendar, details, then Stripe Checkout. `?package=<slug>` preselects a package |
| `/book/confirmed` | Where Stripe sends customers after paying |
| `/shop` | Merch: product grid with category filters (`?category=calendars`) and sorting |
| `/shop/<slug>` | A product: gallery, price, options, details, and "We also think you'd like" |
| `/magazine` | Butts Magazine / Brain Brothel statement and history-tour signup |
| `/contact` | "Tell us your idea" form |

- **Packages and prices:** [`src/config/packages.ts`](src/config/packages.ts). Prices are whole dollars for one booking block. A `null` price shows "Pricing soon" and that package can't be booked online. Slugs are used in booking links and stored on bookings, so keep them stable.
- **Shop products:** [`src/config/products.ts`](src/config/products.ts). These are placeholders (names, prices and copy) until the products come from Stripe; each product's `slug` is its URL and will match its Stripe product. Add photos by importing them into a product's `images`. Checkout isn't connected yet, so **Add to cart** shows "Coming soon" and visitors can join the list instead.
- **Booking hours:** [`src/config/booking.ts`](src/config/booking.ts): block length (2 hours), cleanup time after each booking (2 hours), opening hours, open days, notice needed and how far ahead the calendar goes.
- **Navigation, tagline, location:** `site` in [`src/config/site.ts`](src/config/site.ts).
- **Logo:** artwork from the logo deck (option 3 lettering, option 7 heart) in [`src/assets/brand/`](src/assets/brand/), rendered by [`Wordmark`](src/components/site/Wordmark.tsx). Each comes in `light` (for dark backgrounds) and `dark` ink.
- **Photos:** every image slot is a [`Photo`](src/components/site/Photo.tsx) that shows a labelled placeholder until it gets a `src`. To add a real photo, put it in `src/assets/`, import it, and pass it as `src`; the label says which shot belongs there.
- **Bookings:** see [Bookings](#bookings) below.
- **Signups:** the newsletter forms (footer, home page, magazine page) save to the `subscribers` table.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script          | What it does                     |
| --------------- | -------------------------------- |
| `npm run dev`   | Start the dev server with hot reload |
| `npm run build` | Production build                 |
| `npm start`     | Serve the production build       |
| `npm run lint`  | Run ESLint                       |

## Configuration

- **Site name, description, social links, admin time zone:** `siteConfig` in [`src/config/site.ts`](src/config/site.ts). Social links with an empty `href` are hidden.
- **Hero photo:** [`src/assets/hero.jpg`](src/assets/hero.jpg). Replace the file (same name) to change it; the darkening overlay lives in [`src/app/(site)/home.module.css`](src/app/(site)/home.module.css).

## Supabase

Email signups and admin accounts live in [Supabase](https://supabase.com). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (and in Vercel's environment variables).

One-time setup in the Supabase dashboard:

1. **Database:** open the SQL Editor and run each file in [`supabase/migrations/`](supabase/migrations/) in order (oldest first). They create the `subscribers`, `admins`, `contact_submissions`, `bookings` and `blocked_times` tables and their row-level security policies.
2. **Auth URLs:** under Authentication → URL Configuration, set the Site URL to the production domain and add `http://localhost:3000/**` and `https://<your-domain>/**` to Redirect URLs, so confirmation emails link back to the right place.

## Forms

All forms submit to Server Actions in [`src/app/actions.ts`](src/app/actions.ts):

- **Newsletter** (`subscribe`): validates the address and saves it to `subscribers` via [`src/lib/subscribers.ts`](src/lib/subscribers.ts). Visitors can add their email but row-level security stops anyone except admins from reading the list.
- **Tell us your idea** (`submitContact`, on `/contact`): name, email, optional phone, who's asking (saved as `inquiryType`) and a message. Saved to `contact_submissions` and emailed via Formspree.
- **Booking** (`submitBooking`, on `/book`): see [Bookings](#bookings).

## Admin dashboard

Only accounts you've granted access can see the dashboard:

- `/admin`: totals, requests to review, the next bookings, and the latest signups and messages. **View website** in the sidebar opens the site.
- `/admin/bookings`: requests to approve or decline, then upcoming, past, declined and cancelled bookings. Open one to approve or decline it, email the customer, mark it paid, see the payment in Stripe, or cancel it (with an optional full refund).
- `/admin/bookings/blocked`: block off days or hours so they can't be booked.
- `/admin/email-list`: every email signup
- `/admin/contact`: contact form messages, filterable by read status. Opening a message marks it read; messages can be marked unread or deleted.

1. Create an account at `/signup` and confirm it from the email Supabase sends.
2. Grant access by running this in the Supabase SQL Editor:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'person@example.com';
   ```

3. Sign in at `/login`.

Accounts without a row in `admins` see a "waiting for access" screen and can't read any data. To remove access, delete the person's row from `admins`.

Access is enforced in three places: [`src/proxy.ts`](src/proxy.ts) redirects signed-out visitors, [`src/lib/auth.ts`](src/lib/auth.ts) checks admin status before rendering, and the database policies refuse to return rows to anyone else.

## Project structure

```
src/
  assets/hero.jpg       Opium bed photo (home page hero)
  assets/brand/         Logo artwork
  app/
    layout.tsx          Fonts, metadata
    (site)/             The website: layout, pages, styles
    actions.ts          Signup, contact and booking Server Actions
    globals.css         Global styles and color tokens
    (auth)/             /login and /signup pages, auth Server Actions
    auth/confirm/       Handles the email confirmation link
    admin/              Admin dashboard (sidebar layout, pages, actions)
  components/
    site/               Website components (header, footer, photo slots, forms, ...)
    SocialLinks.tsx     Social icons
  config/site.ts        Editable site content
  config/packages.ts    Packages and prices
  lib/
    auth.ts             Admin session checks
    contact.ts          Contact form storage
    subscribers.ts      Signup storage
    supabase/           Supabase clients for server code and the proxy
  proxy.ts              Refreshes sessions, guards /admin
supabase/migrations/    Database schema
```

## Bookings

Customers pick a package, then a day and start time from the calendar (each booking is one 2-hour block and holds the **whole house**, plus 2 hours afterwards to clean up and take a break, so bookings are always at least 2 hours apart), enter their details and review. The calendar only offers times inside the opening hours that don't overlap another booking or request, a checkout in progress, or a blocked time, and the database refuses overlapping bookings outright, so two people can never get the same time.

What happens next depends on `mode` in [`src/config/booking.ts`](src/config/booking.ts):

- **`"request"` (now, during renovations):** the customer sends a **request**, which holds the time. It appears in the admin under **Bookings → Requests** (with a badge in the sidebar) and the owner gets a Formspree email. Open it and **Approve** (the booking is confirmed; then send the contract and invoice yourself) or **Decline** (the time goes back on the calendar). The customer isn't emailed automatically either way. Once the invoice is paid, click **Mark as paid**. Packages without a price can be requested; the rate shows as "To be confirmed".
- **`"payOnline"` (later):** the last step becomes **Pay & book** and sends the customer to Stripe Checkout. The slot is held for 30 minutes while they pay, released if they back out, and confirmed when Stripe reports the payment. Stripe emails the receipt. Packages need a price to be bookable.

Everything lives in [`src/lib/bookings.ts`](src/lib/bookings.ts); the calendar reads `/api/availability`, which only ever returns times.

### Setup

1. **Database:** run each bookings migration in the Supabase SQL Editor, in order: [`20261208000000_bookings.sql`](supabase/migrations/20261208000000_bookings.sql), then [`20261209000000_booking_requests.sql`](supabase/migrations/20261209000000_booking_requests.sql), then [`20261210000000_cleanup_time.sql`](supabase/migrations/20261210000000_cleanup_time.sql).
2. **Supabase secret key:** Project Settings → API Keys → secret key, as `SUPABASE_SECRET_KEY` in `.env.local` and Vercel. The site uses it on the server to check availability and save bookings. Never expose it to the browser.
3. **Prices (optional for requests):** set a `price` for each package in [`src/config/packages.ts`](src/config/packages.ts).

### Turning on online payment

1. Give every package a price.
2. **Stripe keys:** Developers → API keys → secret key, as `STRIPE_SECRET_KEY` (start with `sk_test_…`).
3. **Stripe webhook:** Developers → Webhooks → add endpoint `https://<your-domain>/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. **Receipts:** in Stripe, Settings → Customer emails, turn on "Successful payments".
5. Set `mode: "payOnline"` in [`src/config/booking.ts`](src/config/booking.ts).

To test locally, use Stripe's test keys and forward webhooks with the [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/stripe/webhook` (it prints a `whsec_…` secret to use). Test card: `4242 4242 4242 4242`, any future date and CVC. Even without the webhook, the confirmation page records the payment when the customer lands on it.
