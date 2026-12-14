/**
 * Login cookies can't be read by scripts on the page, so a script injected
 * into the site couldn't steal an admin's session. Nothing in the browser
 * needs them: all Supabase calls happen on the server.
 */
export const authCookieOptions = {
  httpOnly: true,
  // Only over HTTPS, except on localhost.
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;
