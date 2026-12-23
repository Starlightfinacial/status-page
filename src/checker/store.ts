import type { D1Database } from "@cloudflare/workers-types";

import type { Result, Status } from "./check";
import { messages } from "./messages";
import type { Service } from "./services";

const HISTORY_DAYS = 90;
const DAY_MS = 86_400_000;

/** How long a service has to stay up before its incident is resolved. Half a minute short, as checks can run early. */
const MONITOR_MS = 9.5 * 60_000;

/** Response times are kept for every minute of the last three hours. A `bucket` is a minute. */
const BUCKET_MS = 60_000;
const BUCKETS = 180;

/** YYYY-MM-DD in the TIME_ZONE setting. */
function dayOf(time: number, timeZone: string): string {
  const format = (timeZone: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
  try {
    return format(timeZone || "UTC");
  } catch {
    // A mistyped time zone mustn't stop the checks.
    return format("UTC");
  }
}

/** The last `count` calendar days, oldest first. Steps in UTC so daylight saving can't skip a day. */
function lastDays(count: number, now: number, timeZone: string): string[] {
  const today = Date.parse(`${dayOf(now, timeZone)}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(today - (count - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}

/**
 * A failed check of a `paused` service is expected, so it opens no incident and doesn't count towards uptime.
 * `scheduledAt` is when the check was due, so one that starts a little late still lands in its own minute.
 */
export async function saveResults(
  env: CloudflareEnv,
  results: Result[],
  paused: Set<string>,
  now: number,
  scheduledAt: number,
) {
  const db = env.DB;
  const day = dayOf(now, env.TIME_ZONE);
  const bucket = Math.floor(scheduledAt / BUCKET_MS);
  const statements = results.flatMap(({ service, name, status, latencyMs }) => {
    const expected = status !== "operational" && paused.has(service);
    return [
      // Before `current` is updated, because it needs the previous status.
      ...(status === "operational"
        ? recordRecovery(db, service, name, now)
        : expected
          ? []
          : recordProblem(db, service, name, status, now)),
      db
        .prepare(
          `INSERT INTO current (service, status, latency_ms, checked_at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (service) DO UPDATE SET
           status = excluded.status, latency_ms = excluded.latency_ms, checked_at = excluded.checked_at`,
        )
        .bind(service, status, latencyMs, now),
      ...(expected
        ? []
        : [
            db
              .prepare(
                `INSERT INTO daily (service, day, total, degraded, outage) VALUES (?1, ?2, 1, ?3, ?4)
         ON CONFLICT (service, day) DO UPDATE SET
           total = total + 1, degraded = degraded + excluded.degraded, outage = outage + excluded.outage`,
              )
              .bind(service, day, Number(status === "degraded"), Number(status === "outage")),
          ]),
      // How long an outage took to fail says nothing about speed.
      ...(status === "outage"
        ? []
        : [
            db
              .prepare(
                `INSERT INTO latency (service, bucket, total_ms, checks) VALUES (?1, ?2, ?3, 1)
               ON CONFLICT (service, bucket) DO UPDATE SET
                 total_ms = total_ms + excluded.total_ms, checks = checks + 1`,
              )
              .bind(service, bucket, latencyMs),
          ]),
      db.prepare(`DELETE FROM latency WHERE service = ?1 AND bucket <= ?2`).bind(service, bucket - BUCKETS),
    ];
  });
  if (statements.length) await db.batch(statements);
}

/** The last step that moved an incident forward. The same message isn't repeated until there's a newer one. */
const lastMove = (...stages: string[]) =>
  `COALESCE((SELECT MAX(id) FROM incident_updates WHERE incident_id = incidents.id AND status IN (${stages.map((stage) => `'${stage}'`).join(", ")})), 0)`;

/**
 * Moves an open incident to monitoring when its service comes back, then resolves it once that has lasted. The order matters.
 * One that a person opened is theirs to close.
 */
function recordRecovery(db: D1Database, service: string, name: string, now: number) {
  return [
    db
      .prepare(
        `UPDATE incidents SET up_since = COALESCE(up_since, ?2) WHERE service = ?1 AND resolved_at IS NULL AND manual = 0`,
      )
      .bind(service, now),
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, 'resolved', ?2, ?3 FROM incidents WHERE service = ?1 AND resolved_at IS NULL AND manual = 0 AND up_since <= ?4`,
      )
      .bind(service, messages.resolved(name), now, now - MONITOR_MS),
    // It ended when the service came back, so the time spent watching doesn't count towards its length.
    db
      .prepare(
        `UPDATE incidents SET resolved_at = up_since WHERE service = ?1 AND resolved_at IS NULL AND manual = 0 AND up_since <= ?2`,
      )
      .bind(service, now - MONITOR_MS),
    // Once, and again after each fix someone posts. A service that keeps going up and down would fill the page.
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, 'monitoring', CASE WHEN ${lastMove("identified")} > 0 THEN ?2 ELSE ?3 END, ?4
         FROM incidents WHERE service = ?1 AND resolved_at IS NULL AND manual = 0
           AND (${lastMove("monitoring")} = 0 OR ${lastMove("identified")} > ${lastMove("monitoring")})`,
      )
      .bind(service, messages.monitoring, messages.monitoringWithoutFix, now),
  ];
}

/** Opens an incident, or notes that the ongoing one got better, worse or came back. The order matters. */
function recordProblem(db: D1Database, service: string, name: string, status: "degraded" | "outage", now: number) {
  // All that's said on an incident a person opened is that the service has gone down.
  const changed = status === "outage" ? messages.worse(name) : messages.better(name);
  return [
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, 'investigating', note, ?5
         FROM (
           SELECT *, CASE
             WHEN manual = 1 THEN ?6
             WHEN (SELECT status FROM current WHERE service = ?1) = 'operational' THEN ?3
             ELSE ?4
           END AS note
           FROM incidents WHERE service = ?1 AND resolved_at IS NULL
         ) AS incidents
         WHERE note IS NOT NULL AND (SELECT status FROM current WHERE service = ?1) <> ?2
           AND NOT EXISTS (
             SELECT 1 FROM incident_updates
             WHERE incident_id = incidents.id AND message = note AND id > ${lastMove("identified", "monitoring")}
           )`,
      )
      .bind(service, status, messages.returned(name), changed, now, status === "outage" ? changed : null),
    db
      .prepare(
        `INSERT INTO incidents (service, status, started_at) VALUES (?1, ?2, ?3)
         ON CONFLICT (service) WHERE resolved_at IS NULL DO UPDATE SET
           status = CASE WHEN excluded.status = 'outage' THEN 'outage' ELSE status END, up_since = NULL`,
      )
      .bind(service, status, now),
    // Newly opened: start its timeline.
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, 'reported', ?2, ?3 FROM incidents
         WHERE service = ?1 AND resolved_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM incident_updates WHERE incident_id = incidents.id)`,
      )
      .bind(service, messages.investigating(name), now),
  ];
}

type CurrentRow = { service: string; status: Status; latency_ms: number; checked_at: number };
type LatencyRow = { service: string; bucket: number; ms: number };
type DailyRow = { service: string; day: string; total: number; degraded: number; outage: number };
type IncidentRow = {
  id: number;
  service: string;
  status: "degraded" | "outage";
  started_at: number;
  resolved_at: number | null;
  manual: number;
};
type UpdateRow = {
  id: number;
  incident_id: number;
  status: "reported" | "investigating" | "identified" | "maintenance" | "monitoring" | "resolved";
  message: string;
  created_at: number;
};

/** The public payload. Deliberately has no URLs or error text. */
export async function readStatus(env: CloudflareEnv, services: Service[], now: number) {
  const db = env.DB;
  const days = lastDays(HISTORY_DAYS, now, env.TIME_ZONE);
  const thisBucket = Math.floor(now / BUCKET_MS);
  const [current, daily, incidents, updates, latency] = await db.batch([
    db.prepare(`SELECT service, status, latency_ms, checked_at FROM current`),
    db.prepare(`SELECT service, day, total, degraded, outage FROM daily WHERE day >= ?1`).bind(days[0]),
    db.prepare(
      `SELECT id, service, status, started_at, resolved_at, manual FROM incidents ORDER BY started_at DESC, id DESC`,
    ),
    db.prepare(
      `SELECT id, incident_id, status, COALESCE(edited, message) AS message, created_at FROM incident_updates WHERE hidden = 0 ORDER BY id DESC`,
    ),
    db
      .prepare(`SELECT service, bucket, total_ms / checks AS ms FROM latency WHERE bucket >= ?1`)
      .bind(thisBucket - BUCKETS - 1),
  ]);

  const currentByService = new Map((current.results as CurrentRow[]).map((row) => [row.service, row]));
  const dailyByKey = new Map((daily.results as DailyRow[]).map((row) => [`${row.service}:${row.day}`, row]));
  const updatesByIncident = Map.groupBy(updates.results as UpdateRow[], (row) => row.incident_id);
  const latencyByKey = new Map(
    (latency.results as LatencyRow[]).map((row) => [`${row.service}:${row.bucket}`, row.ms]),
  );
  // The latest check may still be running, so end on the newest minute recorded, up to two back.
  const newest = Math.max(thisBucket - 2, ...(latency.results as LatencyRow[]).map(({ bucket }) => bucket));
  const firstBucket = newest - BUCKETS + 1;
  const names = new Map(services.map(({ id, name }) => [id, name]));

  return {
    services: services.map(({ id, name, description, chosenStatus }) => {
      const latest = currentByService.get(id);
      const history = days.map((day) => {
        const row = dailyByKey.get(`${id}:${day}`);
        return { day, total: row?.total ?? 0, degraded: row?.degraded ?? 0, outage: row?.outage ?? 0 };
      });
      const total = history.reduce((sum, row) => sum + row.total, 0);
      const outage = history.reduce((sum, row) => sum + row.outage, 0);
      return {
        id,
        name,
        description,
        status: latest?.status ?? null,
        chosenStatus,
        checkedAt: latest?.checked_at ?? null,
        // Degraded still counts as up.
        uptime: total ? (total - outage) / total : null,
        history,
        latencyMs: latest && latest.status !== "outage" ? latest.latency_ms : null,
        // Oldest first, ending now. Null where nothing answered.
        latency: Array.from({ length: BUCKETS }, (_, i) => latencyByKey.get(`${id}:${firstBucket + i}`) ?? null),
      };
    }),
    incidents: (incidents.results as IncidentRow[])
      // Deleting every message takes the incident off the page.
      .filter(({ id, service }) => names.has(service) && updatesByIncident.has(id))
      .map(({ id, service, status, started_at, resolved_at, manual }) => ({
        id,
        service: names.get(service)!,
        status,
        startedAt: started_at,
        resolvedAt: resolved_at,
        manual: manual === 1,
        // Newest first.
        updates: (updatesByIncident.get(id) ?? []).map((update) => ({
          id: update.id,
          status: update.status,
          message: update.message,
          createdAt: update.created_at,
        })),
      })),
  };
}
