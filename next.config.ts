import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

// Sent with every page.
const securityHeaders = [
  // Other sites can't show ours in a frame, e.g. to trick an admin into
  // clicking something, and forms and scripts can't be pointed elsewhere.
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://checkout.stripe.com",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Photos uploaded in the admin dashboard, for the shop and the website.
    remotePatterns: supabaseUrl
      ? ["product-images", "site-photos"].map(
          (bucket) => new URL(`/storage/v1/object/public/${bucket}/**`, supabaseUrl),
        )
      : [],
  },
};

export default nextConfig;
