import type { Status } from "@/lib/status";

/** Days of history shown on a phone, where 90 bars would be too thin to read. */
export const MOBILE_DAYS = 30;

/** For a <summary> that has its own chevron. */
export const summaryClassName = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

export const cardClassName =
  "rounded-2xl border border-black/[.08] bg-white/80 shadow-[0_12px_32px_-20px_rgba(0,0,0,0.25)] backdrop-blur dark:border-white/10 dark:bg-zinc-900/80 dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)]";

/** `glow` is the light behind the headline; `hex` is for the tab icon. */
export const STATUS: Record<Status, { label: string; fill: string; text: string; glow: string; hex: string }> = {
  operational: {
    label: "Operational",
    fill: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
    glow: "bg-emerald-500/20 dark:bg-emerald-500/20",
    hex: "#10b981",
  },
  degraded: {
    label: "Degraded",
    fill: "bg-amber-400",
    text: "text-amber-700 dark:text-amber-400",
    glow: "bg-amber-400/25 dark:bg-amber-400/15",
    hex: "#fbbf24",
  },
  outage: {
    label: "Outage",
    fill: "bg-red-500",
    text: "text-red-700 dark:text-red-400",
    glow: "bg-red-500/20 dark:bg-red-500/20",
    hex: "#ef4444",
  },
  maintenance: {
    label: "Maintenance",
    fill: "bg-blue-500",
    text: "text-blue-700 dark:text-blue-400",
    glow: "bg-blue-500/20 dark:bg-blue-500/20",
    hex: "#3b82f6",
  },
  offline: {
    label: "Offline",
    fill: "bg-zinc-500",
    text: "text-zinc-600 dark:text-zinc-400",
    glow: "bg-zinc-400/20 dark:bg-zinc-400/10",
    hex: "#71717a",
  },
  unknown: {
    label: "Unknown",
    fill: "bg-zinc-400",
    text: "text-zinc-600 dark:text-zinc-400",
    glow: "bg-zinc-400/20 dark:bg-zinc-400/10",
    hex: "#a1a1aa",
  },
};
