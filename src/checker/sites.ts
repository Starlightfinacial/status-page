import type { D1Database } from "@cloudflare/workers-types";

import { checkOnce } from "./check";
import { getServices, type Service } from "./services";
import { saveResults } from "./store";

const DEGRADED_MS = 1000;
/** Cloudflare allows 50 outside requests a run on its free plan, and a failing site takes two. */
const MAX_SITES = 20;

/** Returns the address with https:// if it has no protocol, or null if it isn't a web address. */
function parseUrl(value: string): string | null {
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, username, password } = new URL(url);
  if (!/^https?:$/.test(protocol) || username || password) return null;
  return hostname.includes(".") || hostname === "localhost" ? url : null;
}

/** Nobody will be checking it, so an incident left open would never close. */
const endIncident = (db: D1Database, id: string, now: number) =>
  db
    .prepare(`UPDATE incidents SET resolved_at = COALESCE(up_since, ?2) WHERE service = ?1 AND resolved_at IS NULL`)
    .bind(id, now);

type Input = { name?: unknown; url?: unknown; description?: unknown };
type Site = { name: string; url: string; description: string };
type Row = { id: string; name: string; url: string | null; degradedMs: number };

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The tidied site, or what's wrong with it. */
function parseSite(input: Input): Site | string {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const name = text(input.name);
  const description = text(input.description);
  const url = parseUrl(text(input.url));
  if (!name) return "Give the site a name.";
  if (name.length > 60) return "Keep the name under 60 characters.";
  if (description.length > 200) return "Keep the description under 200 characters.";
  if (!url || url.length > 500)
    return "That's not a web address. Use one like example.com or https://example.com/health.";
  return { name, url, description };
}

/** Tries an address, because a mistyped one would show everyone an outage that isn't real. */
async function tryAddress(site: Site, { id, degradedMs }: Pick<Service, "id" | "degradedMs">) {
  const result = await checkOnce({ ...site, id, degradedMs, chosenStatus: null });
  const reason = result.reason?.startsWith("HTTP") ? result.reason : "no answer";
  const problem =
    result.status === "outage"
      ? `That address didn't work (${reason}), so nothing was saved. Check it and try again.`
      : null;
  return { result, problem };
}

/** Starts checking a site, if it answers. One that was removed picks up where it left off if the name is the same. */
export async function addSite(env: CloudflareEnv, input: Input, now: number): Promise<string | null> {
  const db = env.DB;
  const site = parseSite(input);
  if (typeof site === "string") return site;

  const services = await getServices(db);
  if (services.length >= MAX_SITES) return `You can check up to ${MAX_SITES} sites. Remove one first.`;
  if (services.some(({ name }) => sameName(name, site.name))) return "There's already a site with that name.";

  const { results: rows } = await db
    .prepare(`SELECT id, name, url, degraded_ms AS degradedMs FROM services`)
    .all<Row>();
  const removed = rows.find(({ name, url }) => !url?.trim() && sameName(name, site.name));
  const { id, degradedMs } = removed ?? { id: newId(site.name, rows), degradedMs: DEGRADED_MS };

  const { result, problem } = await tryAddress(site, { id, degradedMs });
  if (problem) return problem;

  await db.batch([
    // A check that was already running when it was removed can have opened one.
    endIncident(db, id, now),
    db
      .prepare(
        `INSERT INTO services (id, name, description, url, degraded_ms, position)
         SELECT ?1, ?2, ?3, ?4, ?5, COALESCE(MAX(position), 0) + 1 FROM services WHERE true
         ON CONFLICT (id) DO UPDATE SET name = excluded.name, description = excluded.description, url = excluded.url`,
      )
      .bind(id, site.name, site.description, site.url, degradedMs),
  ]);
  // So it isn't Unknown until the next check. A slow first answer is left for that check to confirm.
  if (result.status === "operational") await saveResults(env, [result], new Set(), Date.now(), Date.now());
  return null;
}

/** An id from the name that no other site has, even a removed one. */
function newId(name: string, rows: Row[]) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "site";
  let id = base;
  for (let n = 2; rows.some((row) => row.id === id); n++) id = `${base}-${n}`;
  return id;
}

/** Changes a site's name, address or description. Its history stays with it. */
export async function editSite(db: D1Database, id: unknown, input: Input): Promise<string | null> {
  const site = parseSite(input);
  if (typeof site === "string") return site;

  const services = await getServices(db);
  const existing = services.find((known) => known.id === id);
  if (!existing) return "That site has been removed.";
  if (services.some((other) => other !== existing && sameName(other.name, site.name))) {
    return "There's already a site with that name.";
  }
  // The rest can still be changed while the site is down.
  if (site.url !== existing.url) {
    const { problem } = await tryAddress(site, existing);
    if (problem) return problem;
  }
  await db
    .prepare(`UPDATE services SET name = ?2, description = ?3, url = ?4 WHERE id = ?1 AND TRIM(url) <> ''`)
    .bind(existing.id, site.name, site.description, site.url)
    .run();
  return null;
}

/** Stops checking a site and takes it off the page. It's kept without its address, so its history can come back. */
export async function removeSite(db: D1Database, id: unknown, now: number): Promise<string | null> {
  if (typeof id !== "string") return "That site doesn't exist.";
  const [removed] = await db.batch([
    db
      .prepare(`UPDATE services SET url = NULL, chosen_status = NULL WHERE id = ?1 AND TRIM(url) <> '' RETURNING id`)
      .bind(id),
    endIncident(db, id, now),
    db.prepare(`DELETE FROM current WHERE service = ?1`).bind(id),
    db.prepare(`DELETE FROM latency WHERE service = ?1`).bind(id),
  ]);
  return removed.results.length ? null : "That site has already been removed.";
}
