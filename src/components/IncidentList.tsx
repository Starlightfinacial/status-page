"use client";

import { Chevron } from "@/components/Chevron";
import { IncidentUpdates } from "@/components/IncidentUpdates";
import { LocalTime } from "@/components/LocalTime";
import { STAGE_LABEL, StageIcon } from "@/components/StageIcon";
import { useTimeZone } from "@/components/useTimeZone";
import { formatDate, formatDuration } from "@/lib/format";
import type { Incident } from "@/lib/status";
import { summaryClassName } from "@/lib/statusStyles";

/** How many past incidents show before the rest are tucked behind "Show older incidents". */
const RECENT = 5;

/** Every incident: ongoing ones first, then past ones by the day they started where the visitor is, newest first. */
export function IncidentList({
  incidents,
  loadedAt,
}: {
  incidents: Incident[];
  loadedAt: number;
}) {
  const timeZone = useTimeZone();
  if (incidents.length === 0) {
    return <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">No incidents.</p>;
  }

  const dayOf = ({ startedAt }: Incident) => formatDate(startedAt, timeZone);
  const ongoing = incidents.filter(({ resolvedAt }) => resolvedAt === null);
  const past = incidents.filter(({ resolvedAt }) => resolvedAt !== null);
  const recent = past.slice(0, RECENT);
  const older = past.slice(RECENT);
  return (
    <>
      {ongoing.length > 0 && <Days days={new Map([["Ongoing", ongoing]])} loadedAt={loadedAt} />}
      <Days days={Map.groupBy(recent, dayOf)} loadedAt={loadedAt} />
      {older.length > 0 && (
        <details className="group/older">
          <summary
            className={`${summaryClassName} mt-10 inline-block rounded-full border border-black/[.12] px-4 py-2 text-sm font-medium transition-colors group-open/older:hidden hover:bg-black/[.04] dark:border-white/[.18] dark:hover:bg-white/[.06]`}
          >
            Show {older.length} older {older.length === 1 ? "incident" : "incidents"}
          </summary>
          <Days days={Map.groupBy(older, dayOf)} continues={dayOf(recent[recent.length - 1])} loadedAt={loadedAt} />
        </details>
      )}
    </>
  );
}

/** `continues` is the day already on screen above, which doesn't need its heading again. */
function Days({
  days,
  continues,
  loadedAt,
}: {
  days: Map<string, Incident[]>;
  continues?: string;
  loadedAt: number;
}) {
  return [...days].map(([day, incidents]) => (
    <div key={day} className="mt-8">
      {day !== continues && (
        <h3 className="border-b border-black/[.1] pb-3 text-lg font-semibold tracking-tight dark:border-white/[.14]">
          {day}
        </h3>
      )}
      <ul className="divide-y divide-black/[.06] dark:divide-white/[.08]">
        {incidents.map(({ id, service, status, startedAt, resolvedAt, updates = [] }) => (
          <li key={id}>
            {/* It can be opened before React loads, which isn't a mismatch worth reporting. */}
            <details suppressHydrationWarning className="group/incident">
              <summary
                className={`${summaryClassName} -mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-black/[.03] dark:hover:bg-white/[.04]`}
              >
                {updates.length > 0 && (
                  <span title={STAGE_LABEL[updates[0].status]} className="-mr-1 shrink-0">
                    <StageIcon stage={updates[0].status} />
                    <span className="sr-only">{STAGE_LABEL[updates[0].status]}: </span>
                  </span>
                )}
                <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                  <h4 className="font-medium">
                    {service}
                    <span className="sr-only">{status === "outage" ? " outage" : " degraded"}</span>
                  </h4>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    <LocalTime time={startedAt} short />
                  </p>
                </div>
                <span className="shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                  {resolvedAt !== null && <span className="sr-only">Lasted </span>}
                  {formatDuration((resolvedAt ?? loadedAt) - startedAt)}
                  {resolvedAt === null && " so far"}
                </span>
                <Chevron className="shrink-0 text-zinc-400 group-open/incident:rotate-180" />
              </summary>
              <div className="pt-2 pb-6">
                <IncidentUpdates updates={updates} loadedAt={loadedAt} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  ));
}
