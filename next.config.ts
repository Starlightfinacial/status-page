import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leave cacheComponents off: with it on, the built page hangs on Cloudflare (OpenNext doesn't fully support it yet).
  reactCompiler: true,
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

// Makes the bindings in wrangler.jsonc available in `next dev`.
initOpenNextCloudflareForDev();
