"use client";

import { useState, useTransition } from "react";

import { saveChange, type Change } from "@/app/admin/actions";

/** Saves a change, then calls `onSaved`. What's typed is kept if it fails. */
export function useChange() {
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const save = (change: Change, onSaved?: () => void) =>
    startSaving(async () => {
      let problem: string | null;
      try {
        problem = await saveChange(change);
      } catch {
        problem = "That didn't save. Check your connection, or reload the page to sign in again.";
      }
      startSaving(() => {
        setError(problem);
        if (!problem) onSaved?.();
      });
    });
  return { save, saving, error };
}
