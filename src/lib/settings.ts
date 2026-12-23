import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";

/** From `vars` in wrangler.jsonc. Read on each request, so a page is never built with someone else's. */
export async function getSettings() {
  await connection();
  const { SITE_NAME, APP_URL } = getCloudflareContext().env;
  return { siteName: SITE_NAME || "Service", appUrl: /^https?:\/\//i.test(APP_URL) ? APP_URL : null };
}
