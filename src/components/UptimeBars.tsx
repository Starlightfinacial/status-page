"use client";

import type { CSSProperties } from "react";

import { scrubClassName, tipClassName, useScrub } from "@/components/useScrub";
import { formatDay, formatDuration, formatUptime } from "@/lib/format";
import type { Day } from "@/lib/status";
import { MOBILE_DAYS } from "@/lib/statusStyles";

/**
 * One bar per day, oldest on the left. The coloured part grows with how long the problem lasted, so a blip doesn't
 * look like a lost day. Point at a day, drag across on a phone, or use the arrow keys to read it.
 */
export function UptimeBars({ name, history }: { name: string; history: Day[] }) {
  const last = history.length - 1;
  const firstMobile = Math.max(0, history.length - MOBILE_DAYS);
  const { active, props } = useScrub(last, (event) => {
    // Not event.target: a touch keeps its first target while the finger moves.
    const bar = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-day]");
    return bar && event.currentTarget.contains(bar) ? Number(bar.dataset.day) : null;
  });
  const shown = history[active ?? last];
  if (!shown) return null;

  return (
    <div
      {...props}
      aria-label={`${name}, day by day`}
      aria-valuetext={`${formatDay(shown.day)}: ${describe(shown).join(", ")}`}
      className={`${scrubClassName} flex h-full`}
    >
      {history.map((day, index) => (
        <div
          key={day.day}
          data-day={index}
          className={`min-w-0 flex-1 px-px sm:max-lg:px-0.5 transition-opacity motion-reduce:transition-none ${index < firstMobile ? "hidden sm:block" : ""} ${active !== null && active !== index ? "opacity-45" : ""}`}
        >
          <Bar day={day} />
        </div>
      ))}

      {active !== null && (
        <div
          aria-hidden
          // Shifted left by its own position along the row, so it never runs past either end.
          style={
            {
              "--at": `${(active / Math.max(1, last)) * 100}%`,
              "--at-mobile": `${(Math.max(0, active - firstMobile) / Math.max(1, last - firstMobile)) * 100}%`,
            } as CSSProperties
          }
          className={`${tipClassName} left-(--at-mobile) -translate-x-(--at-mobile) sm:left-(--at) sm:-translate-x-(--at)`}
        >
          <p className="text-zinc-500 dark:text-zinc-400">{formatDay(shown.day)}</p>
          {describe(shown).map((line) => (
            <p key={line} className="mt-0.5 font-medium tabular-nums">
              {line}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Every day is the same shape: faint when nothing was recorded, otherwise green, filling up from the bottom. */
function Bar({ day: { total, degraded, outage } }: { day: Day }) {
  if (total === 0) return <div className="h-full rounded-full bg-black/[.07] dark:bg-white/[.08]" />;
  return (
    <div className="flex h-full flex-col justify-end overflow-hidden rounded-full bg-emerald-500">
      {degraded > 0 && <div className={`bg-amber-400 ${height(degraded, outage > 0)}`} />}
      {outage > 0 && <div className={`bg-red-500 ${height(outage, degraded > 0)}`} />}
    </div>
  );
}

/** Steps rather than a true scale, on which ten minutes of a day would be invisible. */
function height(minutes: number, shared: boolean) {
  if (minutes < 15) return "h-1/4";
  if (minutes < 120) return shared ? "h-2/5" : "h-1/2";
  return shared ? "h-1/2" : "h-full";
}

/** Checks run once a minute, so the number that failed is roughly how many minutes it lasted. */
function describe({ total, degraded, outage }: Day) {
  if (total === 0) return ["No data"];
  if (outage + degraded === 0) return ["No problems"];
  return [
    ...(outage > 0 ? [`Down for about ${formatDuration(outage * 60_000)}`] : []),
    ...(degraded > 0 ? [`Degraded for about ${formatDuration(degraded * 60_000)}`] : []),
    `${formatUptime((total - outage) / total)} uptime`,
  ];
}
