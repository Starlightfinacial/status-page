"use client";

import { useTimeZone } from "@/components/useTimeZone";
import { formatShortTime, formatTime } from "@/lib/format";

/** A time in the visitor's own time zone. */
export function LocalTime({ time, short = false }: { time: number; short?: boolean }) {
  const format = short ? formatShortTime : formatTime;
  const timeZone = useTimeZone();
  return <time dateTime={new Date(time).toISOString()}>{format(time, timeZone)}</time>;
}
