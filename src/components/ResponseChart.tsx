"use client";

import { scrubClassName, tipClassName, useScrub } from "@/components/useScrub";
import { formatDuration, formatMs } from "@/lib/format";

const STEP_MS = 60_000;

/** Response time for every minute of the last three hours, oldest first. Null where nothing answered. */
export function ResponseChart({ name, latency }: { name: string; latency: (number | null)[] }) {
  const last = latency.length - 1;
  const { active, props } = useScrub(last, (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return Math.min(last, Math.max(0, Math.round(((event.clientX - left) / width) * last)));
  });

  const top = niceCeiling(Math.max(0, ...latency.flatMap((ms) => ms ?? [])));
  const y = (ms: number) => 100 - (ms / top) * 100;
  const runs = unbroken(latency);
  const shown = latency[active ?? last];
  const reading = shown === null ? "No data" : formatMs(shown);
  const when = (active ?? last) === last ? "Now" : `${formatDuration((last - (active ?? last)) * STEP_MS)} ago`;
  const at = active === null ? 0 : (active / last) * 100;

  return (
    <div {...props} aria-label={`${name} response time`} aria-valuetext={`${when}: ${reading}`} className={`${scrubClassName} h-full`}>
      <div aria-hidden className="absolute inset-0 border-y border-dashed border-black/[.08] dark:border-white/[.1]" />
      {runs.length > 0 && (
        <span aria-hidden className="absolute top-1 left-0 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
          {formatMs(top)}
        </span>
      )}
      <svg
        aria-hidden
        viewBox={`0 0 ${last} 100`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible fill-none text-emerald-500 dark:text-emerald-400"
      >
        {runs.map((run) => {
          const line = run.map(([index, ms], i) => `${i ? "L" : "M"}${index} ${y(ms).toFixed(2)}`).join("");
          return (
            <g key={run[0][0]}>
              <path d={`${line}V100H${run[0][0]}Z`} className="fill-current opacity-10 dark:opacity-15" />
              {/* A lone point still draws, as a dot, because the caps are round. */}
              <path
                d={run.length > 1 ? line : `${line}h0.001`}
                stroke="currentColor"
                strokeWidth={run.length > 1 ? 1.75 : 5}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          );
        })}
      </svg>

      {active !== null && (
        <div aria-hidden>
          <div className="absolute inset-y-0 w-px bg-black/20 dark:bg-white/25" style={{ left: `${at}%` }} />
          {shown !== null && (
            <div
              className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900 dark:bg-emerald-400"
              style={{ left: `${at}%`, top: `${y(shown)}%` }}
            />
          )}
          {/* Shifted left by its own position, so it never runs past either end. */}
          <div className={tipClassName} style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}>
            <p className="text-zinc-500 dark:text-zinc-400">{when}</p>
            <p className="mt-0.5 font-medium tabular-nums">{reading}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Stretches with data, as [index, ms] pairs, so the line breaks where there's none. */
function unbroken(latency: (number | null)[]) {
  const runs: [number, number][][] = [];
  latency.forEach((ms, index) => {
    if (ms === null) return;
    if (index > 0 && latency[index - 1] !== null) runs[runs.length - 1].push([index, ms]);
    else runs.push([[index, ms]]);
  });
  return runs;
}

/** The next round number up, with some room above the line. */
function niceCeiling(max: number) {
  const target = Math.max(50, max * 1.15);
  const step = 10 ** Math.floor(Math.log10(target));
  return ([1, 2, 3, 5].find((multiple) => multiple * step >= target) ?? 10) * step;
}
