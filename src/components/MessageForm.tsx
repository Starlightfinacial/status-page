"use client";

import type { ReactNode } from "react";

export const fieldClassName =
  "w-full rounded-xl border border-black/[.15] bg-white px-3.5 py-2.5 text-base text-black dark:border-white/[.18] dark:bg-black dark:text-zinc-50 sm:text-[15px]";
export const submitButtonClassName =
  "rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50 dark:bg-white dark:text-black";
/** Opens a form. */
export const openButtonClassName =
  "mt-5 rounded-full border border-black/[.12] px-4 py-2 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.18] dark:hover:bg-white/[.06]";
export const quietButtonClassName =
  "rounded-full px-3 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-black/[.05] disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/[.08]";

/** A message box with a save button. `children` go above it and `actions` beside the button. */
export function MessageForm({
  message,
  onChange,
  onSubmit,
  submit,
  saving,
  error,
  children,
  actions,
}: {
  message: string;
  onChange: (message: string) => void;
  onSubmit: () => void;
  submit: string;
  saving: boolean;
  error: string | null;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="space-y-3"
    >
      {children}
      <textarea
        aria-label="Message"
        required
        maxLength={2000}
        rows={5}
        value={message}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldClassName} block leading-relaxed`}
      />
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className={submitButtonClassName}
        >
          {saving ? "Saving…" : submit}
        </button>
        {actions}
      </div>
    </form>
  );
}
