import type { D1Database } from "@cloudflare/workers-types";

import { messages } from "./messages";
import { CHOSEN_STATUSES } from "./services";

type Chosen = (typeof CHOSEN_STATUSES)[number];
type Problem = "degraded" | "outage" | "maintenance" | "offline";

/** What the incident says when it opens. */
const OPENING: Record<Problem, (name: string) => string> = {
  degraded: messages.investigating,
  outage: messages.investigating,
  maintenance: messages.maintenance,
  offline: messages.offline,
};

/** What it says when the status changes while it's already open. */
const CHANGED: Record<Problem, (name: string) => string> = {
  degraded: messages.better,
  outage: messages.worse,
  maintenance: messages.maintenance,
  offline: messages.offline,
};

const isProblem = (status: Chosen | null): status is Problem => status !== null && status in OPENING;

/**
 * Sets what the status page says about a service, or null to leave it to the checks, and keeps its incident in step.
 * One that someone opened with "New incident" is about something else, so it's left alone.
 */
export async function chooseStatus(db: D1Database, service: unknown, status: unknown, now: number) {
  const chosen = status as Chosen | null;
  if (chosen !== null && !CHOSEN_STATUSES.includes(chosen)) return "Choose a status.";
  const before = await db
    .prepare(
      `SELECT s.name, s.chosen_status AS chosen, c.status AS checked
       FROM services s LEFT JOIN current c ON c.service = s.id WHERE s.id = ?1`,
    )
    .bind(service ?? null)
    .first<{ name: string; chosen: Chosen | null; checked: Chosen | null }>();
  if (!before) return "That service doesn't exist.";
  if (before.chosen === chosen) return null;

  const wasPlanned = before.chosen === "maintenance" || before.chosen === "offline";
  const save = db.prepare(`UPDATE services SET chosen_status = ?2 WHERE id = ?1`).bind(service, chosen);
  if (isProblem(chosen)) {
    const changed = (before.chosen ?? before.checked) !== chosen;
    await db.batch([save, ...openIncident(db, service, before.name, chosen, changed, now)]);
  } else if (chosen === "operational" || (chosen === null && wasPlanned && before.checked === "operational")) {
    const message = before.chosen === "maintenance" ? messages.maintained(before.name) : messages.resolved(before.name);
    await db.batch([save, ...closeIncident(db, service, message, now)]);
  } else if (chosen === null) {
    // The checker takes it from here, and closes it once the service has stayed up.
    await db.batch([
      save,
      db
        .prepare(
          `UPDATE incidents SET manual = 0, follows_status = 0, up_since = NULL
           WHERE service = ?1 AND resolved_at IS NULL AND follows_status = 1`,
        )
        .bind(service),
    ]);
  } else {
    await save.run();
  }
  return null;
}

/** Opens an incident, or takes over the checker's if there is one. The order matters. */
function openIncident(db: D1Database, service: unknown, name: string, chosen: Problem, changed: boolean, now: number) {
  const visible = `EXISTS (SELECT 1 FROM incident_updates WHERE incident_id = incidents.id AND hidden = 0)`;
  const later = chosen === "maintenance" ? "maintenance" : "investigating";
  return [
    db
      .prepare(
        `INSERT INTO incidents (service, status, started_at, manual, follows_status) VALUES (?1, ?2, ?3, 1, 1)
         ON CONFLICT (service) WHERE resolved_at IS NULL DO UPDATE SET
           status = CASE WHEN excluded.status = 'outage' THEN 'outage' ELSE status END,
           manual = 1, follows_status = 1, up_since = NULL
         WHERE manual = 0 OR follows_status = 1 OR NOT ${visible}`,
      )
      .bind(service, chosen === "outage" || chosen === "offline" ? "outage" : "degraded", now),
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, CASE WHEN ${visible} THEN ?7 ELSE ?2 END, CASE WHEN ${visible} THEN ?4 ELSE ?3 END, ?5
         FROM incidents
         WHERE service = ?1 AND resolved_at IS NULL AND follows_status = 1 AND (?6 = 1 OR NOT ${visible})`,
      )
      .bind(
        service,
        chosen === "degraded" || chosen === "outage" ? "reported" : later,
        OPENING[chosen](name),
        CHANGED[chosen](name),
        now,
        Number(changed),
        later,
      ),
  ];
}

function closeIncident(db: D1Database, service: unknown, message: string, now: number) {
  return [
    db
      .prepare(
        `INSERT INTO incident_updates (incident_id, status, message, created_at)
         SELECT id, 'resolved', ?2, ?3 FROM incidents WHERE service = ?1 AND resolved_at IS NULL AND follows_status = 1`,
      )
      .bind(service, message, now),
    db
      .prepare(
        `UPDATE incidents SET resolved_at = ?2 WHERE service = ?1 AND resolved_at IS NULL AND follows_status = 1`,
      )
      .bind(service, now),
  ];
}
