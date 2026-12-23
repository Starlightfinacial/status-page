const dateTime = (timeZone?: string) =>
  new Intl.DateTimeFormat("en-AU", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });

const date = new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });

/** Such as "22 December 2026". */
export const formatDate = (time: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-AU", { timeZone, day: "numeric", month: "long", year: "numeric" }).format(time);

/** In the time zone of wherever this runs, unless one is given. */
export const formatTime = (time: number, timeZone?: string) => dateTime(timeZone).format(time);

/** Without the year or time zone, for lists that already make those clear. */
export function formatShortTime(time: number, timeZone?: string) {
  // Joined here because browsers disagree on whether to write "at" or a comma.
  const day = new Intl.DateTimeFormat("en-AU", { timeZone, day: "numeric", month: "short" });
  const clock = new Intl.DateTimeFormat("en-AU", { timeZone, hour: "numeric", minute: "2-digit" });
  return `${day.format(time)}, ${clock.format(time)}`;
}

/** `day` is a YYYY-MM-DD calendar day. */
export const formatDay = (day: string) => date.format(new Date(`${day}T00:00:00Z`));

/** Rounds down, so 100% only ever means no downtime at all. */
export const formatUptime = (uptime: number) => `${(Math.floor(uptime * 10_000) / 100).toFixed(uptime === 1 ? 0 : 2)}%`;

export const formatMs = (ms: number) => `${Math.round(ms).toLocaleString("en-AU")} ms`;

export function formatDuration(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`;
  return hours % 24 ? `${Math.floor(hours / 24)} d ${hours % 24} hr` : `${Math.floor(hours / 24)} d`;
}

/** Roughly how long ago, such as "3 hr ago" or "2 days ago". */
export function formatAgo(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
