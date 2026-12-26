import type { NextConfig } from "next";

// Static export: the whole site is plain files in `out/`, so it can be hosted anywhere
// (Vercel, Netlify, Cloudflare Pages, GitHub Pages) and never "sleeps".
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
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
