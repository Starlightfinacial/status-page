import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Nothing here is revalidated (live data is fetched on every request), so
// prerendered pages can be served from static assets without an R2 bucket.
const config = {
  ...defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache }),
  // `yarn build` runs OpenNext, so tell OpenNext to run Next.js directly.
  buildCommand: "yarn next build",
};

export default config;
