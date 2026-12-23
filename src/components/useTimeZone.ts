import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The visitor's time zone. UTC until their browser takes over, so the first render matches the server's HTML. */
export const useTimeZone = () =>
  useSyncExternalStore(
    subscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
