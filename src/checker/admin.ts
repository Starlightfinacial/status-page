import { chooseStatus } from "./chosenStatus";
import { getServices } from "./services";
import { addSite, editSite, removeSite } from "./sites";

const STAGES = ["reported", "investigating", "identified", "maintenance", "monitoring", "resolved"];
const MAX_LENGTH = 2000;

type Change = {
  action?: unknown;
  id?: unknown;
  service?: unknown;
  stage?: unknown;
  status?: unknown;
  message?: unknown;
  name?: unknown;
  url?: unknown;
  description?: unknown;
};

/** Makes one change for /admin, and returns what's wrong if it can't. The caller checks who's asking. */
export async function applyChange(env: CloudflareEnv, change: Change, now: number): Promise<string | null> {
  const db = env.DB;
  const { action, id, service, stage, status } = change;
  if (action === "status") return chooseStatus(db, service, status, now);
  if (action === "add-site") return addSite(env, change, now);
  if (action === "edit-site") return editSite(db, service, change);
  if (action === "remove-site") return removeSite(db, service, now);

  const message = typeof change.message === "string" ? change.message.trim() : "";
  if (action !== "delete" && !message) return "Write a message first.";
  if (message.length > MAX_LENGTH) return `Keep the message under ${MAX_LENGTH.toLocaleString("en-AU")} characters.`;
  if (action !== "open" && !Number.isSafeInteger(id)) return "That's not a valid id.";

  switch (action) {
    case "open": {
      if (!(await getServices(db)).some((known) => known.id === service)) return "That service doesn't exist.";
      const [opened] = await db.batch([
        db
          .prepare(
            `INSERT INTO incidents (service, status, started_at, manual) VALUES (?1, 'degraded', ?2, 1)
             ON CONFLICT (service) WHERE resolved_at IS NULL
             -- One with every message deleted isn't on the page, so take it over.
             DO UPDATE SET manual = 1, started_at = excluded.started_at
             WHERE NOT EXISTS (SELECT 1 FROM incident_updates WHERE incident_id = incidents.id AND hidden = 0)
             RETURNING id`,
          )
          .bind(service, now),
        db
          .prepare(
            `INSERT INTO incident_updates (incident_id, status, message, created_at)
             SELECT id, 'reported', ?2, ?3 FROM incidents
             WHERE service = ?1 AND resolved_at IS NULL AND manual = 1 AND started_at = ?3`,
          )
          .bind(service, message, now),
      ]);
      return opened.results.length ? null : "That service already has an ongoing incident. Post to that one instead.";
    }
    case "post": {
      if (typeof stage !== "string" || !STAGES.includes(stage)) return "Choose a stage.";
      const [posted] = await db.batch([
        db
          .prepare(
            `INSERT INTO incident_updates (incident_id, status, message, created_at)
             SELECT id, ?2, ?3, ?4 FROM incidents WHERE id = ?1 AND resolved_at IS NULL RETURNING id`,
          )
          .bind(id, stage, message, now),
        // It ended when the service came back, if the checker saw that.
        db
          .prepare(
            `UPDATE incidents SET resolved_at = COALESCE(up_since, ?3)
             WHERE id = ?1 AND resolved_at IS NULL AND ?2 = 'resolved'`,
          )
          .bind(id, stage, now),
        // It's over, or nearly, so stop showing the status that was chosen for it.
        db
          .prepare(
            `UPDATE services SET chosen_status = NULL
             WHERE ?2 IN ('monitoring', 'resolved')
               AND id = (SELECT service FROM incidents WHERE id = ?1 AND follows_status = 1
                         AND (resolved_at IS NULL OR resolved_at >= ?3))`,
          )
          .bind(id, stage, now),
        // The checker takes it from here, and resolves it once the service has gone long enough without an error.
        db
          .prepare(
            `UPDATE incidents SET manual = 0, follows_status = 0, up_since = NULL
             WHERE id = ?1 AND resolved_at IS NULL AND manual = 1 AND ?2 = 'monitoring'`,
          )
          .bind(id, stage),
      ]);
      return posted.results.length ? null : "This incident has already been resolved.";
    }
    case "edit": {
      const { results } = await db
        .prepare(`UPDATE incident_updates SET edited = ?2 WHERE id = ?1 AND hidden = 0 RETURNING id`)
        .bind(id, message)
        .all();
      return results.length ? null : "That message has been deleted.";
    }
    case "delete":
      await db.prepare(`UPDATE incident_updates SET hidden = 1 WHERE id = ?1`).bind(id).run();
      return null;
    default:
      return "Unknown change.";
  }
}
