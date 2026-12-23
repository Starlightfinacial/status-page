import { useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Reading a chart one point at a time: point at it, drag across on a phone, or use the arrow keys.
 * `indexAt` finds the point under the pointer. Spread `props` on the chart's element.
 */
export function useScrub(last: number, indexAt: (event: PointerEvent<HTMLElement>) => number | null) {
  const [active, setActive] = useState<number | null>(null);

  const point = (event: PointerEvent<HTMLElement>) => {
    const index = indexAt(event);
    if (index !== null) setActive(index);
  };
  const clear = () => setActive(null);

  const press = (event: KeyboardEvent) => {
    const from = active ?? last;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[event.key];
    if (event.key === "Escape") clear();
    if (to === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, to)));
  };

  return {
    active,
    props: {
      role: "slider",
      tabIndex: 0,
      "aria-valuemin": 0,
      "aria-valuemax": last,
      "aria-valuenow": active ?? last,
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: clear,
      onPointerCancel: clear,
      onFocus: (event: React.FocusEvent) => {
        if (event.currentTarget.matches(":focus-visible")) setActive((index) => index ?? last);
      },
      onBlur: clear,
      onKeyDown: press,
    },
  };
}

export const scrubClassName =
  "relative cursor-crosshair touch-pan-y rounded-sm outline-offset-4 outline-current focus-visible:outline-2";

export const tipClassName =
  "pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg border border-black/[.08] bg-white px-3 py-2 text-xs whitespace-nowrap shadow-lg dark:border-white/[.145] dark:bg-zinc-800";
