import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";
import { cache } from "react";

import { getServices } from "@/checker/services";
import { readStatus } from "@/checker/store";

/** Checks run every minute, so a result older than this means the checker itself has stopped. */
const STALE_MS = 5 * 60_000;

export type Status = "operational" | "degraded" | "outage" | "maintenance" | "offline" | "unknown";

export type Day = { day: string; total: number; degraded: number; outage: number };

export type Service = {
  id: string;
  name: string;
  description: string;
  /** What to show: the chosen status if there is one, or else the checked one. */
  status: Status;
  checkedStatus: Status;
  /** Set by a person in /admin. */
  chosenStatus: Status | null;
  checkedAt: number | null;
  uptime: number | null;
  history: Day[];
  /** Null when the last check got no answer. */
  latencyMs: number | null;
  /** Every minute of the last three hours, oldest first. */
  latency: (number | null)[];
};

export type Incident = {
  id: number;
  service: string;
  status: "degraded" | "outage";
  startedAt: number;
  resolvedAt: number | null;
  /** Opened by a person in /admin, so only they can resolve it. */
  manual: boolean;
  /** Newest first. */
  updates: IncidentUpdate[];
};

export type IncidentUpdate = {
  id: number;
  status: "reported" | "investigating" | "identified" | "maintenance" | "monitoring" | "resolved";
  message: string;
  createdAt: number;
};

/** Live status for every service, or null when the database can't be read. Loaded once per request. */
export const getStatus = cache(async () => {
  await connection();
  try {
    const { env } = getCloudflareContext();
    const now = Date.now();
    const { services, incidents } = await readStatus(env, await getServices(env.DB), now);
    const current = services.map((service): Service => {
      const fresh = service.checkedAt !== null && now - service.checkedAt < STALE_MS;
      const checkedStatus = fresh && service.status ? service.status : "unknown";
      return { ...service, checkedStatus, status: service.chosenStatus ?? checkedStatus };
    });
    const checks = current.flatMap(({ checkedAt }) => checkedAt ?? []);

    return {
      services: current,
      incidents,
      overall: overallStatus(current),
      /** Nothing has been checked lately, so the checker has stopped. */
      stopped: current.some(({ checkedStatus }) => checkedStatus === "unknown"),
      checkedAt: checks.length ? Math.min(...checks) : null,
      loadedAt: now,
    };
  } catch (error) {
    console.warn("Couldn't load status. Has the database been set up?", error);
    return null;
  }
});

/** The worst status wins; "unknown" only shows when nothing is known to be broken. */
function overallStatus(services: Service[]): Status {
  const has = (status: Status) => services.some((service) => service.status === status);
  if (has("outage")) return "outage";
  if (has("degraded")) return "degraded";
  if (has("maintenance")) return "maintenance";
  if (has("offline")) return "offline";
  if (has("unknown") || services.length === 0) return "unknown";
  return "operational";
}
