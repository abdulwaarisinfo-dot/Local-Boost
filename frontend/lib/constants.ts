// Brand constants — change here, reflected everywhere.
// Never import from NEXT_PUBLIC_* at module level in server components:
// these are inlined at build time for client bundles only.
export const BRAND_NAME = "Local Boost";
export const BRAND_TAGLINE = "Get more Google reviews. Reply to every one.";
export const BRAND_DESCRIPTION =
  "A QR card your customers scan, and AI-drafted replies you approve. Made for local businesses.";

// Contact — driven by env vars; fall back to empty strings so callers can gate.
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// Google help links — official support articles, not guessed URLs.
// URL verified against Google's public documentation format.
export const GOOGLE_BUSINESS_PROFILE_SETUP_URL =
  "https://support.google.com/business/answer/2911778";
export const GOOGLE_GET_REVIEWS_HELP_URL =
  "https://support.google.com/business/answer/9798848";
