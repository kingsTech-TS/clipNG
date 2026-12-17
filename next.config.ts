import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      // Paystack's return URL (PAYSTACK_CALLBACK_URL) has been set to /payments/callback in some
      // backend envs; the verify page lives at /wallet/verify. Query (?reference=&trxref=) passes through.
      { source: "/payments/callback", destination: "/wallet/verify", permanent: false },
    ];
  },
  images: {
    // Campaign covers, avatars and logos are delivered by Cloudinary (signed direct uploads).
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
