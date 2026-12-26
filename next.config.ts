import path from "node:path";
import type { NextConfig } from "next";
import { retiredRoutes } from "./apps/web/src/lib/retired-routes";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  transpilePackages: ["@truepointers/commerce", "@truepointers/tokens"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com" }],
  },
  redirects: async () => retiredRoutes,
};

export default nextConfig;
