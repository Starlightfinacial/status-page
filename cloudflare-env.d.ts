import type { D1Database, SendEmail } from "@cloudflare/workers-types";

declare global {
  /** Bindings and settings from wrangler.jsonc. */
  interface CloudflareEnv {
    DB: D1Database;
    /** Missing until alert emails are set up. */
    EMAIL?: SendEmail;
    SITE_NAME: string;
    APP_URL: string;
    TIME_ZONE: string;
    ACCESS_TEAM_DOMAIN: string;
    ACCESS_AUD: string;
    STATUS_URL: string;
    ALERT_FROM: string;
  }
}
