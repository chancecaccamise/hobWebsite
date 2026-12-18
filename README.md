# House of Butts

Boudoir studio website built with [Next.js](https://nextjs.org) (App Router, TypeScript), with Supabase for signups, messages, bookings and the admin dashboard, and Stripe for payments.

## Website

The site lives in [`src/app/(site)/`](src/app/(site)/), sharing a header and footer:

| Route | Page |
| --- | --- |
| `/` | Home: hero, intro, the four shoot types, photographers, packages, Butts Magazine teaser |
| `/packages` | Choose Your Ass-Venture: every package, the house rules and the spaces |
| `/book` | Book and pay: package, an open time on the calendar, details, then Stripe Checkout. `?package=<slug>` preselects a package |
| `/book/confirmed` | Where Stripe sends customers after paying |
| `/shop` | Merch: product grid with category filters (`?category=calendars`) and sorting |
| `/shop/<slug>` | A product: gallery, price, options, details, and "We also think you'd like" |
| `/magazine` | Butts Magazine: statement of interest, covers, Brain Brothel essay and history-tour signup |
| `/contact` | "Tell us your idea" form |

- **Packages and prices:** [`src/config/packages.ts`](src/config/packages.ts), in whole dollars for one booking block. This is the only place to change a price: checkout creates or updates the matching Stripe product (`hob_<slug>`) itself, in test and live mode. A `null` price shows "Pricing soon" and can't be paid for online. `addOns` makes the customer pick one when booking. `bookOnline: false` (elopements, bespoke requests) links to the contact page instead, with the form set up for its `contactTopic`. Slugs are used in links, in Stripe and on bookings, so keep them stable. The house rules are in the same file.
- **Shop:** products, photos, prices, categories and the shop page wording are all edited in the admin dashboard. See [Shop](#shop) below.
- **Booking hours:** [`src/config/booking.ts`](src/config/booking.ts): block length (2 hours), cleanup time after each booking (2 hours), opening hours, open days, notice needed and how far ahead the calendar goes.
- **Navigation, tagline, location:** `site` in [`src/config/site.ts`](src/config/site.ts).
- **Logo:** artwork from the logo deck (option 3 lettering, option 7 heart) in [`src/assets/brand/`](src/assets/brand/), rendered by [`Wordmark`](src/components/site/Wordmark.tsx). Each comes in `light` (for dark backgrounds) and `dark` ink.
- **Photos:** every photo on the website except the logos is changed in the admin dashboard. See [Photos](#photos) below.
- **Butts Magazine:** logo and covers from the art kit are in [`src/assets/magazine/`](src/assets/magazine/). When the Substack is live, put its URL in `siteConfig.substack` in [`src/config/site.ts`](src/config/site.ts): **Read on Substack** buttons appear on `/magazine` and the home page, and "Coming soon" goes away.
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
- **House rules and legal notice:** the footer on every page reads them from [`src/config/house-rules.ts`](src/config/house-rules.ts).

## Supabase

Email signups and admin accounts live in [Supabase](https://supabase.com). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (and in Vercel's environment variables).

One-time setup in the Supabase dashboard:

1. **Database:** open the SQL Editor and run each file in [`supabase/migrations/`](supabase/migrations/) in order (oldest first). They create the tables for signups, admins, messages, bookings, the shop and the website's photos, their row-level security policies, and the storage buckets for photos.
2. **Auth URLs:** under Authentication → URL Configuration, set the Site URL to the production domain and add `http://localhost:3000/**` and `https://<your-domain>/**` to Redirect URLs, so confirmation emails link back to the right place.

## Forms

All forms submit to Server Actions in [`src/app/actions.ts`](src/app/actions.ts):

- **Newsletter** (`subscribe`): validates the address and saves it to `subscribers` via [`src/lib/subscribers.ts`](src/lib/subscribers.ts). Visitors can add their email but row-level security stops anyone except admins from reading the list.
- **Tell us your idea** (`submitContact`, on `/contact`): name, email, optional phone, who's asking (saved as `inquiryType`) and a message. Saved to `contact_submissions` and emailed via Formspree.
- **Booking** (`submitBooking`, on `/book`): see [Bookings](#bookings).

**Spam limits** ([`src/lib/form-limits.ts`](src/lib/form-limits.ts)): one visitor can send 5 booking requests a day, 5 messages an hour and 10 newsletter signups an hour, and one email address can have 3 booking requests waiting at a time. The per-visitor limits need [`20261216000000_form_limits.sql`](supabase/migrations/20261216000000_form_limits.sql) to have been run; without it they're skipped.

## Policies, search and sharing

- **Policies:** [`/privacy`](src/app/(site)/privacy/page.tsx), [`/terms`](src/app/(site)/terms/page.tsx) and [`/cancellations`](src/app/(site)/cancellations/page.tsx), linked in the footer. They describe how the site works now, including that bookings are requests. Update them when that changes, above all before turning on online payment.
- **Google:** `/sitemap.xml` lists the pages (shop products join once they have a photo) and `/robots.txt` keeps search engines out of the dashboard. The live address is `siteConfig.url` in [`src/config/site.ts`](src/config/site.ts).
- **Shared links** show [`public/share.jpg`](public/share.jpg) (1200 × 630); shop products use their own photo.

## Admin dashboard

Only accounts you've granted access can see the dashboard:

- `/admin`: totals, requests to review, the next bookings, and the latest signups and messages. **View website** in the sidebar opens the site.
- `/admin/bookings`: requests to approve or decline, then bookings awaiting payment, upcoming, past, declined and cancelled. Open one to approve it and send the invoice, send a new invoice, move it to another time, email the customer, mark it paid, see the payment in Stripe, or cancel it (with an optional full refund).
- `/admin/bookings/new`: add a booking by hand, e.g. an elopement or bespoke request. **Make a booking** on a contact message opens it filled in.
- `/admin/bookings/blocked`: block off days or hours so they can't be booked.
- `/admin/products`: the shop's products. Add, edit, duplicate, reorder, hide or delete them.
- `/admin/products/categories`: the filters at the top of the shop.
- `/admin/products/shop-page`: the shop's heading and intro, and the shipping & returns text shown on every product.
- `/admin/photos`: the photos on each page of the website.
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

Adding an admin gives them everything in the dashboard, including refunds and customer details, so only add people who need it.

**Keeping it secure**

- Run [`20261215000000_least_privilege.sql`](supabase/migrations/20261215000000_least_privilege.sql) once this version of the website is live. Visitors then have no database access at all; the signup and contact forms save through the server with `SUPABASE_SECRET_KEY`.
- In Supabase → Authentication, turn off new signups once every admin has an account, and set the minimum password length to 12.
- Login cookies can't be read by scripts, and other sites can't frame ours (see `next.config.ts`).
- Any new Server Action or lib function that changes data has to call `requireAdmin()`, and any new table needs row-level security with an `is_admin()` policy.

Access is enforced in three places: [`src/proxy.ts`](src/proxy.ts) redirects signed-out visitors, [`src/lib/auth.ts`](src/lib/auth.ts) checks admin status before rendering, and the database policies refuse to return rows to anyone else.

## Project structure

```
src/
  assets/home/          Home page photos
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
  config/photo-spots.ts Photos admins can change, and the originals
  lib/
    auth.ts             Admin session checks
    contact.ts          Contact form storage
    site-photos.ts      Website photo storage: public reads, admin changes
    site-photo-types.ts Website photo types, checks and cropping
    photo-storage.ts    Upload links for photos
    products.ts         Shop storage: public reads, admin changes, photos
    product-input.ts    Checks what the product form sends
    product-types.ts    Shop types, limits and price formatting
    subscribers.ts      Signup storage
    supabase/           Supabase clients for server code and the proxy
  proxy.ts              Refreshes sessions, guards /admin
supabase/migrations/    Database schema
```

## Photos

Admins change the website's photos from **Admin → Website → Photos**, and changes show as soon as they're saved.

**Setup:** run [`20261217000000_site_photos.sql`](supabase/migrations/20261217000000_site_photos.sql) in the Supabase SQL Editor. It creates the `site_photos` table and the `site-photos` storage bucket. Until it has run, the website shows its original photos and the dashboard page says what to run.

How it works:

- **Spots:** every place with a photo is listed in [`src/config/photo-spots.ts`](src/config/photo-spots.ts), with its original photos, how many it can have, and how the website crops it. To add one, list it there and show it on the page with `getSitePhotos()`.
- **Originals:** these are in [`src/assets/`](src/assets/). A spot only has a row in `site_photos` once an admin changes it, and **Use original photo** deletes the row. If the database can't be reached, the website shows the originals.
- **Focal point:** the part of the photo to keep in view when it's cropped (CSS `object-position`).
- **Uploads:** shrunk in the browser to 2400 px, which also removes location data. iPhone photos (HEIC) are converted to JPG there too, with `heic-to`. Uploads no spot uses any more are deleted on the next save.
- **Two admins at once:** works like the shop, below.

The photo used when a link is shared is separate: see [`public/share.jpg`](public/share.jpg).

## Shop

Admins run the shop from **Admin → Shop**, and changes show on the website as soon as they're saved. Online checkout isn't connected yet, so **Add to cart** shows "Coming soon" and visitors can join the list instead.

**Setup:** run [`20261214000000_shop.sql`](supabase/migrations/20261214000000_shop.sql) in the Supabase SQL Editor. It creates the tables, the `product-images` storage bucket, and the ten placeholder products the shop was designed with. The website needs `SUPABASE_SECRET_KEY` to read products (see [Bookings](#bookings)). Until the migration has run, the shop shows as empty.

How it works:

- **Status:** only **Active** products show in the shop. **Draft** and **Archived** ones are visible to admins only; **Preview** shows how a saved product will look.
- **Options and variants:** a product can have up to three options (Size, Color, …). Every combination is a variant with its own price, original price, stock and SKU. A product without options has one variant.
- **Price:** an empty price shows "Price soon". An original price higher than the price shows crossed out, with a Sale badge if the product has no other badge.
- **Stock:** empty means it isn't counted; 0 shows "Sold out". Stock counts and SKUs are never sent to visitors. Nothing lowers stock automatically until checkout exists.
- **Photos:** shrunk in the browser to 2400 px, which also removes location data, then uploaded straight to Supabase Storage. Photos no product uses any more are deleted when a product is saved or deleted.
- **Two admins at once:** saving over someone else's newer changes is refused with a message, instead of losing their work.

The shop's data is cached (`getShop` in [`src/lib/products.ts`](src/lib/products.ts)) and refreshed whenever an admin saves. Changes made directly in Supabase can take up to an hour to show.

## Bookings

Customers pick a package, then a day and start time from the calendar (each booking is one 2-hour block and holds the **whole house**, plus 2 hours afterwards to clean up and take a break, so bookings are always at least 2 hours apart), enter their details and review. The calendar only offers times inside the opening hours that don't overlap another booking or request, a checkout in progress, or a blocked time, and the database refuses overlapping bookings outright, so two people can never get the same time.

What happens next depends on the `NEXT_PUBLIC_BOOKING_MODE` environment variable (`request` if it isn't set):

- **`request`:** the customer sends a **request**, which holds the time. It appears in the admin under **Bookings → Requests** (with a badge in the sidebar) and the owner gets a Formspree email. Open it and **Approve & send invoice** (see [Invoices](#invoices)) or **Decline** (the time goes back on the calendar; the customer isn't emailed). Contracts are still sent by hand. Packages without a price can be requested; the rate shows as "To be confirmed".
- **`payOnline`:** the last step becomes **Pay & book** and sends the customer to Stripe Checkout. The slot is held for 30 minutes while they pay, released if they back out, and confirmed when Stripe reports the payment. Stripe emails the receipt. Packages need a price to be bookable.

Everything lives in [`src/lib/bookings.ts`](src/lib/bookings.ts); the calendar reads `/api/availability`, which only ever returns times.

### Setup

1. **Database:** run each bookings migration in the Supabase SQL Editor, in order: [`20261208000000_bookings.sql`](supabase/migrations/20261208000000_bookings.sql), then [`20261209000000_booking_requests.sql`](supabase/migrations/20261209000000_booking_requests.sql), then [`20261210000000_cleanup_time.sql`](supabase/migrations/20261210000000_cleanup_time.sql), then [`20261218000000_booking_invoices.sql`](supabase/migrations/20261218000000_booking_invoices.sql).
2. **Supabase secret key:** Project Settings → API Keys → secret key, as `SUPABASE_SECRET_KEY` in `.env.local` and Vercel. The site uses it on the server to check availability and save bookings. Never expose it to the browser.
3. **Prices (optional for requests):** set a `price` for each package in [`src/config/packages.ts`](src/config/packages.ts).

### Adding and moving bookings

**Add a booking** (or **Make a booking** on a contact message) is for anything arranged outside the booking page, like elopements and bespoke requests. It starts as a request that holds its time, so it's approved and invoiced like any other. Admins can pick any hour and up to 12 hours, with no minimum notice, but not a time that overlaps another booking (cleanup included) or a blocked time.

**Move this booking** works on requests, unpaid and confirmed bookings. A payment stays with the booking. An unpaid invoice names the old time, so it's replaced with a new one and the time to pay starts again.

### Invoices

In `request` mode, **Approve & send invoice** creates an invoice in Stripe and emails it to the customer (see [Customer emails](#customer-emails)), who pays the full amount on Stripe's page. When approving you can change the amount, the time to pay, and add a message.

1. **Awaiting payment:** the time is held until the deadline. Usually that's 48 hours, or 24 hours before the booking if that's sooner, but always at least 4 hours (`payment` in [`src/config/booking.ts`](src/config/booking.ts)).
2. **Paid:** Stripe tells the website, the booking becomes confirmed and moves to **Upcoming** as "Paid · upcoming", and the owner gets a Formspree email. Paid another way, like cash? Click **Mark as paid**, which closes the invoice.
3. **Not paid in time:** the calendar shows the time as open again. The invoice is cancelled before anyone else can book the time, so nobody pays for a time they've lost. **Send new invoice** brings the booking back if the time is still free.

**Send new invoice** also replaces an unpaid one, to change the price or give more time. Sales tax isn't added to invoices.

If Stripe isn't set up, approving works as before: it confirms the booking straight away and you send the invoice yourself. The live website also does this with a Stripe **test** key, so a real customer never gets a test invoice.

**Setup**

1. **Database:** run [`20261218000000_booking_invoices.sql`](supabase/migrations/20261218000000_booking_invoices.sql) **before** deploying this version; booking pages don't work without it.
2. **Stripe key:** Developers → API keys → secret key, as `STRIPE_SECRET_KEY`: a `sk_live_…` key in Vercel (Production), a `sk_test_…` key everywhere else.
3. **Stripe webhook:** Developers → Webhooks → add endpoint `https://www.houseofbutts.com/api/stripe/webhook` with the event `invoice.paid`. Put its signing secret (`whsec_…`, not an API key) in `STRIPE_WEBHOOK_SECRET`. Without it, a payment is only noticed when an admin opens the dashboard, the bookings list or the booking, which all check with Stripe.
4. **Daily cleanup:** set `CRON_SECRET` in Vercel to a long random value. Once a day Vercel cancels overdue invoices ([`vercel.json`](vercel.json)); it also happens whenever someone books.
5. **In Stripe:** add the logo and colors (Settings → Branding), and turn on receipts for successful payments (Settings → Customer emails).

### Customer emails

Approving a booking emails the customer their invoice: a Pay button, the PDF, the deadline, what happens next and the house rules. **Send new invoice** emails the new one, and **Email it again** sends a reminder. Once they pay, they're emailed a thank you with how to get ready; **Email the confirmation** on a paid booking sends it again. The website sends these through [Resend](https://resend.com), not Stripe. The wording is in [`src/lib/booking-emails.ts`](src/lib/booking-emails.ts) and the pictures in [`src/assets/email/`](src/assets/email/). The other emails still to build are in [`CUSTOMER-EMAILS.md`](CUSTOMER-EMAILS.md).

The booking page only says an invoice was emailed once Resend has accepted it. If a confirmation can't be sent, the booking gets a note saying so.

**To test:** set `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_TEST_TO` in `.env.local`. `EMAIL_TEST_TO` lists your own inboxes, separated by commas; with a Stripe test key, emails only go to those. (The address on your Resend account also works, from Resend's test sender.) Use one of them on a test booking, and pay with the test card below.

**To go live**

1. **Domain:** `houseofbutts.com` is verified in Resend (done December 16, 2026). Keep its DNS records: `resend._domainkey`, `send` and `rsend`.
2. In Vercel (Production), set `RESEND_API_KEY`, `EMAIL_FROM` (like `House of Butts <bookings@houseofbutts.com>`) and `EMAIL_REPLY_TO` (the inbox that gets customers' replies).
3. Use a live Stripe key. With a test key, emails stay in test mode.

Until all of these are set, the live website lets Stripe email its own plain invoice instead.

### Turning on online payment

1. Give every package a price.
2. **Stripe keys:** Developers → API keys → secret key, as `STRIPE_SECRET_KEY` (start with `sk_test_…`).
3. **Stripe webhook:** Developers → Webhooks → add endpoint `https://<your-domain>/api/stripe/webhook` with the events `invoice.paid`, `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. **Receipts:** in Stripe, Settings → Customer emails, turn on "Successful payments".
5. Set `NEXT_PUBLIC_BOOKING_MODE=payOnline`, then redeploy (or restart the dev server).

To test locally, use Stripe's test keys and forward webhooks with the [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/stripe/webhook` (it prints a `whsec_…` secret to use). Test card: `4242 4242 4242 4242`, any future date and CVC. Even without the webhook, the confirmation page records the payment when the customer lands on it.
