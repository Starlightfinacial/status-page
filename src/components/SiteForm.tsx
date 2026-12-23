"use client";

import { useState } from "react";

import { fieldClassName, quietButtonClassName, submitButtonClassName } from "@/components/MessageForm";
import { useChange } from "@/components/useChange";

type Fields = { name: string; url: string; description: string };

const FIELDS = [
  { key: "name", label: "Name", hint: "Shown on the status page.", placeholder: "Docs", maxLength: 60 },
  {
    key: "url",
    label: "Address to check",
    hint: "Not shown on the status page.",
    placeholder: "docs.example.com",
    maxLength: 500,
  },
  {
    key: "description",
    label: "Description (optional)",
    hint: "Shown under the name.",
    placeholder: "Guides and help",
    maxLength: 200,
  },
] as const;

/** Adds a site, or edits the one with this `id`. The checker tries a new address first, so a mistyped one isn't saved. */
export function SiteForm({ id, initial, onClose }: { id?: string; initial?: Fields; onClose: () => void }) {
  const { save, saving, error } = useChange();
  const [site, setSite] = useState<Fields>(initial ?? { name: "", url: "", description: "" });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const { name, url, description } = site;
        const fields = { name, url, description };
        save(id ? { action: "edit-site", service: id, ...fields } : { action: "add-site", ...fields }, onClose);
      }}
      className="space-y-4"
    >
      {FIELDS.map(({ key, label, hint, placeholder, maxLength }) => (
        <label key={key} className="block">
          <span className="text-sm font-medium">{label}</span>
          <input
            type="text"
            inputMode={key === "url" ? "url" : undefined}
            autoCapitalize={key === "url" ? "none" : undefined}
            spellCheck={key !== "url"}
            autoComplete="off"
            required={key !== "description"}
            maxLength={maxLength}
            placeholder={placeholder}
            value={site[key]}
            onChange={(event) => setSite({ ...site, [key]: event.target.value })}
            className={`${fieldClassName} my-1.5`}
          />
          <span className="block text-sm text-zinc-500 dark:text-zinc-400">{hint}</span>
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={saving} className={submitButtonClassName}>
          {saving ? "Checking…" : id ? "Save" : "Add site"}
        </button>
        <button type="button" onClick={onClose} disabled={saving} className={quietButtonClassName}>
          Cancel
        </button>
      </div>
    </form>
  );
}
