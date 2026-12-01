import type { NextConfig } from "next";

// megawatt.fun is served as plain files. `next build` writes them to web/out, and build-site.mjs then assembles the
// site in ../dist: the older static pages first, these pages on top. The server functions in ../api are untouched.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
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
