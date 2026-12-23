"use client";

import { useState } from "react";

import { Chevron } from "@/components/Chevron";
import { LocalTime } from "@/components/LocalTime";
import { MessageForm, quietButtonClassName } from "@/components/MessageForm";
import { STAGE_LABEL, StageIcon } from "@/components/StageIcon";
import { useChange } from "@/components/useChange";
import { formatDuration } from "@/lib/format";
import type { Incident, IncidentUpdate } from "@/lib/status";
import { cardClassName, summaryClassName } from "@/lib/statusStyles";
import { messages } from "@/checker/messages";

type Stage = IncidentUpdate["status"];

const STAGES = Object.keys(STAGE_LABEL) as Stage[];

/** The usual wording for a stage. */
function usual(stage: Stage, service: string, updates: IncidentUpdate[]) {
  switch (stage) {
    case "reported":
      return messages.investigating(service);
    case "investigating":
      return messages.update();
    case "identified":
      return messages.fix(service);
    case "maintenance":
      return messages.maintenance(service);
    case "monitoring":
      return updates.some(({ status }) => status === "identified") ? messages.monitoring : messages.monitoringWithoutFix;
    case "resolved":
      return messages.resolved(service);
  }
}

/** An incident's messages, each of which can be changed or deleted, and a form for the next one while it's ongoing. */
export function IncidentEditor({ incident, loadedAt }: { incident: Incident; loadedAt: number }) {
  const { service, startedAt, resolvedAt, updates = [] } = incident;
  return (
    <details open={resolvedAt === null} className={`${cardClassName} group/incident mt-4`}>
      <summary className={`${summaryClassName} flex items-center gap-4 rounded-2xl p-5`}>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold tracking-tight">{service}</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            <LocalTime time={startedAt} short /> · {formatDuration((resolvedAt ?? loadedAt) - startedAt)}
            {resolvedAt === null && " so far"}
          </p>
        </div>
        <Chevron className="shrink-0 text-zinc-400 group-open/incident:rotate-180" />
      </summary>
      {resolvedAt === null && <NextStage incident={incident} />}
      <ol className="divide-y divide-black/[.06] border-t border-black/[.06] px-5 dark:divide-white/[.08] dark:border-white/[.08]">
        {updates.map((update) => (
          <Message key={update.id} update={update} only={updates.length === 1} />
        ))}
      </ol>
    </details>
  );
}

function NextStage({ incident: { id, service, manual, updates = [] } }: { incident: Incident }) {
  const { save, saving, error } = useChange();
  const [stage, setStage] = useState<Stage>("investigating");
  /** Null until it's been changed from the usual wording. */
  const [typed, setTyped] = useState<string | null>(null);
  const message = typed ?? usual(stage, service, updates);
  return (
    <div className="px-5 pb-5">
      <MessageForm
        message={message}
        onChange={setTyped}
        onSubmit={() => save({ action: "post", id, stage, message }, () => setTyped(null))}
        submit={`Post ${STAGE_LABEL[stage]}`}
        saving={saving}
        error={error}
      >
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Stage</legend>
          {STAGES.map((option) => (
            <label
              key={option}
              className="cursor-pointer rounded-full border border-black/[.12] px-3.5 py-1.5 text-sm font-medium transition-colors has-checked:border-black has-checked:bg-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-500 dark:border-white/[.18] dark:has-checked:border-white dark:has-checked:bg-white dark:has-checked:text-black"
            >
              <input
                type="radio"
                name={`stage-${id}`}
                checked={stage === option}
                onChange={() => {
                  setStage(option);
                  setTyped(null);
                }}
                className="sr-only"
              />
              {STAGE_LABEL[option]}
            </label>
          ))}
        </fieldset>
        {stage === "monitoring" && manual && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            After this, it&apos;s marked Resolved by itself once checks have gone 10 minutes without an error.
          </p>
        )}
        {stage === "resolved" && !manual && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            This closes by itself after 10 minutes without an error. If you close it now and checks are still failing, a new incident opens
            within a minute.
          </p>
        )}
      </MessageForm>
    </div>
  );
}

function Message({ update: { id, status, message, createdAt }, only }: { update: IncidentUpdate; only: boolean }) {
  const { save, saving, error } = useChange();
  /** What's being typed, or null when it isn't being edited. */
  const [draft, setDraft] = useState<string | null>(null);
  const remove = () => {
    const question = only
      ? "Delete this message? It's the only one, so the incident comes off the status page too."
      : `Delete this ${STAGE_LABEL[status]} message?`;
    if (window.confirm(question)) save({ action: "delete", id });
  };
  return (
    <li className="flex gap-3 py-4">
      <StageIcon stage={status} className="shrink-0" />
      <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
        <p className="font-semibold">
          {STAGE_LABEL[status]}{" "}
          <span className="ml-1 text-sm font-normal text-zinc-500 dark:text-zinc-400">
            <LocalTime time={createdAt} short />
          </span>
        </p>
        {draft === null ? (
          <>
            <p className="break-words whitespace-pre-line text-zinc-700 dark:text-zinc-300">{message}</p>
            {error && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                {error}
              </p>
            )}
            <div className="mt-1 -ml-3 flex">
              <button type="button" onClick={() => setDraft(message)} disabled={saving} className={quietButtonClassName}>
                Edit<span className="sr-only"> {STAGE_LABEL[status]} message</span>
              </button>
              <button type="button" onClick={remove} disabled={saving} className={quietButtonClassName}>
                {saving ? "Deleting…" : "Delete"}
                <span className="sr-only"> {STAGE_LABEL[status]} message</span>
              </button>
            </div>
          </>
        ) : (
          <div className="mt-2">
            <MessageForm
              message={draft}
              onChange={setDraft}
              onSubmit={() => save({ action: "edit", id, message: draft }, () => setDraft(null))}
              submit="Save"
              saving={saving}
              error={error}
              actions={
                <button type="button" onClick={() => setDraft(null)} disabled={saving} className={quietButtonClassName}>
                  Cancel
                </button>
              }
            />
          </div>
        )}
      </div>
    </li>
  );
}
