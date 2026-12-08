# House of Butts

Boudoir studio website built with [Next.js](https://nextjs.org) (App Router, TypeScript), with Supabase for signups, messages and the admin dashboard.

## Website

The site lives in [`src/app/(site)/`](src/app/(site)/), sharing a header and footer:

| Route | Page |
| --- | --- |
| `/` | Home: hero, intro, the four shoot types, photographers, packages, Butts Magazine teaser |
| `/packages` | Choose Your Butt-Venture: every package plus the spaces |
| `/book` | Booking request form. `?package=<slug>` preselects a package |
| `/magazine` | Butts Magazine / Brain Brothel statement and history-tour signup |
| `/contact` | "Tell us your idea" form |

- **Packages and prices:** [`src/config/packages.ts`](src/config/packages.ts). A `null` price shows "Pricing soon". Slugs are used in booking links and will map to Stripe prices, so keep them stable.
- **Navigation, tagline, location:** `site` in [`src/config/site.ts`](src/config/site.ts).
- **Logo:** artwork from the logo deck (option 3 lettering, option 7 heart) in [`src/assets/brand/`](src/assets/brand/), rendered by [`Wordmark`](src/components/site/Wordmark.tsx). Each comes in `light` (for dark backgrounds) and `dark` ink.
- **Photos:** every image slot is a [`Photo`](src/components/site/Photo.tsx) that shows a labelled placeholder until it gets a `src`. To add a real photo, put it in `src/assets/`, import it, and pass it as `src`; the label says which shot belongs there.
- **Booking requests:** until Stripe and the bookings dashboard exist, `/book` submits to `requestBooking` in [`src/app/actions.ts`](src/app/actions.ts), which delivers it like a contact message (admin inbox and Formspree email) with subject "Booking request: …" and inquiry type `booking`.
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

1. **Database:** open the SQL Editor and run each file in [`supabase/migrations/`](supabase/migrations/) in order (oldest first). They create the `subscribers`, `admins` and `contact_submissions` tables and their row-level security policies.
2. **Auth URLs:** under Authentication → URL Configuration, set the Site URL to the production domain and add `http://localhost:3000/**` and `https://<your-domain>/**` to Redirect URLs, so confirmation emails link back to the right place.

## Forms

All forms submit to Server Actions in [`src/app/actions.ts`](src/app/actions.ts):

- **Newsletter** (`subscribe`): validates the address and saves it to `subscribers` via [`src/lib/subscribers.ts`](src/lib/subscribers.ts). Visitors can add their email but row-level security stops anyone except admins from reading the list.
- **Tell us your idea** (`submitContact`, on `/contact`): name, email, optional phone, who's asking (saved as `inquiryType`) and a message. Saved to `contact_submissions` and emailed via Formspree.
- **Booking request** (`requestBooking`, on `/book`): see Website above.

## Admin dashboard

Only accounts you've granted access can see the dashboard:

- `/admin`: totals and the latest signups and messages. **View website** in the sidebar opens the site.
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
