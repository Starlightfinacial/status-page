import { LocalTime } from "@/components/LocalTime";
import { STAGE_LABEL, StageIcon } from "@/components/StageIcon";
import { formatAgo } from "@/lib/format";
import type { IncidentUpdate } from "@/lib/status";

/** A timeline, newest first. */
export function IncidentUpdates({ updates, loadedAt }: { updates: IncidentUpdate[]; loadedAt: number }) {
  return (
    <ol className="text-[15px] leading-relaxed">
      {updates.map(({ id, status, message, createdAt }) => (
        <li key={id} className="group/step relative pb-6 pl-10 last:pb-0">
          {/* Joins this step's icon to the next one down. */}
          <span
            aria-hidden
            className="absolute top-7 bottom-0.5 left-[13.5px] w-px bg-black/[.12] group-last/step:hidden dark:bg-white/[.16]"
          />
          <StageIcon stage={status} className="absolute -top-0.5 left-0" />
          <p className="font-semibold">{STAGE_LABEL[status]}</p>
          <p className="max-w-prose break-words whitespace-pre-line text-zinc-700 dark:text-zinc-300">{message}</p>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            <LocalTime time={createdAt} short /> ({formatAgo(loadedAt - createdAt)})
          </p>
        </li>
      ))}
    </ol>
  );
}
