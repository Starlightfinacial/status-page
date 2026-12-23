"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { refresh } from "next/cache";

import { applyChange } from "@/checker/admin";
import { getAdmin } from "@/lib/admin";
import type { IncidentUpdate, Status } from "@/lib/status";

export type Change =
  | { action: "open"; service: string; message: string }
  | { action: "post"; id: number; stage: IncidentUpdate["status"]; message: string }
  | { action: "edit"; id: number; message: string }
  | { action: "delete"; id: number }
  | { action: "status"; service: string; status: Status | null }
  | { action: "add-site"; name: string; url: string; description: string }
  | { action: "edit-site"; service: string; name: string; url: string; description: string }
  | { action: "remove-site"; service: string };

/** Returns what went wrong, or null. `applyChange` validates the change itself. */
export async function saveChange(change: Change): Promise<string | null> {
  // Anyone can call this directly, so the page having checked isn't enough.
  const admin = await getAdmin();
  if (!admin) return "You're signed out. Reload the page to sign in again.";

  const error = await applyChange(getCloudflareContext().env, change, Date.now());
  if (!error) {
    console.log(`${JSON.stringify(change)} by ${admin}`);
    refresh();
  }
  return error;
}
