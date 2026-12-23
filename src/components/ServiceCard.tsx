import type { ReactNode } from "react";

import { Chevron } from "@/components/Chevron";
import { IncidentUpdates } from "@/components/IncidentUpdates";
import { ResponseChart } from "@/components/ResponseChart";
import { StatusLabel } from "@/components/StatusLabel";
import { UptimeBars } from "@/components/UptimeBars";
import { formatMs, formatUptime } from "@/lib/format";
import type { Incident, Service } from "@/lib/status";
import { cardClassName, MOBILE_DAYS, summaryClassName } from "@/lib/statusStyles";

/** Name and status, opening to anything wrong right now and the charts. */
export function ServiceCard({
  service,
  ongoing,
  loadedAt,
  startOpen,
}: {
  service: Service;
  ongoing: Incident[];
  loadedAt: number;
  startOpen: boolean;
}) {
  const { name, description, status, uptime, history, latency } = service;
  const answered = latency?.filter((ms) => ms !== null) ?? [];
  const average = answered.reduce((total, ms) => total + ms, 0) / answered.length;
  return (
    <li className={cardClassName}>
      {/* It can be opened before React loads, which isn't a mismatch worth reporting. */}
      <details open={startOpen} suppressHydrationWarning className="group">
        <summary
          className={`${summaryClassName} flex items-center gap-4 rounded-2xl p-5 transition-colors hover:bg-black/[.02] sm:px-7 dark:hover:bg-white/[.03]`}
        >
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold tracking-tight">{name}</h3>
            {description && <p className="mt-0.5 max-w-prose text-sm text-pretty text-zinc-500 dark:text-zinc-400">{description}</p>}
          </div>
          <span className="shrink-0">
            <StatusLabel status={status} />
          </span>
          <Chevron className="shrink-0 text-zinc-400 group-open:rotate-180" />
        </summary>

        {ongoing.map(({ id, updates = [] }) => (
          <div key={id} className="px-5 pt-3 pb-5 sm:px-7">
            <IncidentUpdates updates={updates} loadedAt={loadedAt} />
          </div>
        ))}

        <div className="grid gap-x-12 gap-y-9 px-5 pt-3 pb-6 sm:px-7 sm:pb-7 lg:grid-cols-[2fr_3fr]">
          {latency && (
            <Metric label="Average response time" value={answered.length ? formatMs(average) : "–"} from="3 hours ago" to="Now">
              <ResponseChart name={name} latency={latency} />
            </Metric>
          )}
          <Metric
            label="Uptime"
            value={uptime === null ? "–" : formatUptime(uptime)}
            from={
              <>
                <span className="sm:hidden">{Math.min(history.length, MOBILE_DAYS)} days ago</span>
                <span className="hidden sm:inline">{history.length} days ago</span>
              </>
            }
            to="Today"
          >
            <UptimeBars name={name} history={history} />
          </Metric>
        </div>
      </details>
    </li>
  );
}

function Metric({
  label,
  value,
  from,
  to,
  children,
}: {
  label: string;
  value: string;
  from: ReactNode;
  to: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-0.5 mb-5 text-[28px] leading-tight font-semibold tracking-tight tabular-nums">{value}</p>
      <div className="h-16">{children}</div>
      <p className="mt-2 flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>{from}</span>
        <span>{to}</span>
      </p>
    </div>
  );
}
