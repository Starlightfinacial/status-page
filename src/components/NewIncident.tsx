"use client";

import { useState } from "react";

import { fieldClassName, MessageForm, openButtonClassName, quietButtonClassName } from "@/components/MessageForm";
import { useChange } from "@/components/useChange";
import { cardClassName } from "@/lib/statusStyles";
import { messages } from "@/checker/messages";

/** For a problem the checker can't see. */
export function NewIncident({ services }: { services: { id: string; name: string }[] }) {
  const { save, saving, error } = useChange();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState("");
  /** Null until it's been changed from the usual wording. */
  const [typed, setTyped] = useState<string | null>(null);
  const service = services.find(({ id }) => id === chosen) ?? services[0];
  const message = typed ?? messages.investigating(service.name);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={openButtonClassName}
      >
        New incident
      </button>
    );
  }

  const close = () => {
    setOpen(false);
    setTyped(null);
  };
  return (
    <div className={`${cardClassName} mt-5 p-5`}>
      <h3 className="mb-4 text-lg font-semibold tracking-tight">New incident</h3>
      <MessageForm
        message={message}
        onChange={setTyped}
        onSubmit={() => save({ action: "open", service: service.id, message }, close)}
        submit="Post incident"
        saving={saving}
        error={error}
        actions={
          <button type="button" onClick={close} disabled={saving} className={quietButtonClassName}>
            Cancel
          </button>
        }
      >
        <select aria-label="Service" value={service.id} onChange={(event) => setChosen(event.target.value)} className={fieldClassName}>
          {services.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          This stays open until you post Resolved, or for 10 minutes without an error after you post Monitoring. It doesn&apos;t change the service&apos;s status or uptime.
        </p>
      </MessageForm>
    </div>
  );
}
