// BACKEND_URL is a build-time server-side variable; it must be set before
// `npm run build` on Render (and in the Dockerfile via ARG/ENV).
// Rewrites bake the destination into the standalone bundle — if the backend
// URL changes the frontend must be rebuilt and redeployed.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  experimental: {
    // Default proxy timeout for rewrites is 30 s, which can cut off slow
    // AI draft-generation requests.  Set to 2 minutes to match the backend's
    // own OpenAI timeout allowance.
    proxyTimeout: 120_000,
  },

  async rewrites() {
    return [
      {
        // All /api/* requests are proxied to the backend, keeping the cookie
        // same-site (browser → Next.js → backend, single domain for the browser).
        source: "/api/:path*",
        destination: `${BACKEND_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
