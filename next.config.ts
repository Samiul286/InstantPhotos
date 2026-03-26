import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Note: Remove 'output: "standalone"' for Vercel deployment
  // Vercel handles this automatically
  /* config options here */
  typescript: {
    ignoreBuildErrors: true, // TODO: Fix TypeScript errors before production
  },
  reactStrictMode: true,
};

export default nextConfig;
