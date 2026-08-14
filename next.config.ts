import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundle Caelus and its browser-safe data into the client so charts
  // calculate in production without Node-only loaders.
  transpilePackages: ["caelus", "caelus-birth", "caelus-wheel"],
};

export default nextConfig;
