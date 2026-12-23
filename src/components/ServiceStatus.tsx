"use client";

import { useState } from "react";

import { quietButtonClassName } from "@/components/MessageForm";
import { SiteForm } from "@/components/SiteForm";
import { StatusLabel } from "@/components/StatusLabel";
import { useChange } from "@/components/useChange";
import type { Site } from "@/lib/admin";
import type { Service, Status } from "@/lib/status";
import { STATUS } from "@/lib/statusStyles";

const PAUSED =
  "Failed checks don't send emails or count against uptime while this is on. Pick Automatic when it's over.";
const NOTE: Partial<Record<Status, string>> = {
  degraded: "Its incident stays open until you pick Operational or Automatic.",
  outage: "Its incident stays open until you pick Operational or Automatic.",
  maintenance: PAUSED,
  offline: PAUSED,
};

const optionClassName =
  "inline-flex items-center rounded-full border px-3 py-1.5 transition-colors disabled:opacity-50 aria-pressed:border-current aria-pressed:bg-black/[.05] dark:aria-pressed:bg-white/[.1] border-black/[.12] hover:bg-black/[.03] dark:border-white/[.18] dark:hover:bg-white/[.05]";

/** Sets what the status page says about a service, or leaves it to the checks. Saves as soon as one is picked. */
export function ServiceStatus({
  service,
  site,
}: {
  service: Pick<Service, "id" | "name" | "chosenStatus" | "checkedStatus">;
  /** Missing if it was only just removed, and then it can't be edited. */
  site?: Site;
}) {
  const [editing, setEditing] = useState(false);
  const { id, name, chosenStatus, checkedStatus } = service;
  const { save, saving, error } = useChange();
  const choose = (status: Status | null) => save({ action: "status", service: id, status });
  const remove = () => {
    const question = `Remove ${name}? It comes off the status page with its incidents, and checks and emails stop. Add it again with the same name to get its history back.`;
    if (window.confirm(question)) save({ action: "remove-site", service: id });
  };
  if (editing && site) {
    return (
      <li className="p-5">
        <h3 className="mb-4 font-semibold break-words">Edit {name}</h3>
        <SiteForm id={id} initial={site} onClose={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="p-5" aria-busy={saving}>
      <div className="flex items-start justify-between gap-4">
        <h3 className="min-w-0 font-semibold break-words">{name}</h3>
        <div className="-my-1 -mr-3 flex shrink-0">
          {site && (
            <button type="button" onClick={() => setEditing(true)} disabled={saving} className={quietButtonClassName}>
              Edit<span className="sr-only"> {name}</span>
            </button>
          )}
          <button type="button" onClick={remove} disabled={saving} className={quietButtonClassName}>
            Remove<span className="sr-only"> {name}</span>
          </button>
        </div>
      </div>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {chosenStatus
          ? `Set by hand. The latest check says ${STATUS[checkedStatus].label.toLowerCase()}.`
          : `Automatic. The latest check says ${STATUS[checkedStatus].label.toLowerCase()}.`}
      </p>
      <div role="group" aria-label={`${name} status`} className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={!chosenStatus}
          disabled={saving}
          onClick={() => choose(null)}
          className={`${optionClassName} text-sm font-medium`}
        >
          Automatic
        </button>
        {(Object.keys(STATUS) as Status[]).map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={chosenStatus === status}
            disabled={saving}
            onClick={() => choose(status)}
            className={`${optionClassName} ${STATUS[status].text}`}
          >
            <StatusLabel status={status} />
          </button>
        ))}
      </div>
      {chosenStatus && NOTE[chosenStatus] && (
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">{NOTE[chosenStatus]}</p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </li>
  );
}
