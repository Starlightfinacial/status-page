import type { ReactNode } from "react";

import { WRENCH } from "@/components/StageIcon";
import type { Status } from "@/lib/status";
import { STATUS } from "@/lib/statusStyles";

/** Phosphor icons. A different shape for each status, so it never relies on colour alone. */
const SHAPES: Record<Status, ReactNode> = {
  operational: (
    <>
      <path d="M88,136l24,24,56-56" />
      <circle cx="128" cy="128" r="96" />
    </>
  ),
  degraded: (
    <>
      <circle cx="128" cy="128" r="96" />
      <path d="M128,136V80" />
      <circle cx="128" cy="172" r="12" className="fill-current stroke-none" />
    </>
  ),
  outage: (
    <>
      <path d="M160,96,96,160M96,96l64,64" />
      <circle cx="128" cy="128" r="96" />
    </>
  ),
  maintenance: <path d={WRENCH} />,
  offline: (
    <>
      <path d="M144,144l-24,24M112,112,88,136M64,112l80,80M58.06,197.94,24,232M112,64l80,80M197.94,58.06,232,24" />
      <path d="M132,180l-29,29a24,24,0,0,1-33.94,0L47,186.91A24,24,0,0,1,47,153l29-29" />
      <path d="M180,132l29-29a24,24,0,0,0,0-33.94L186.91,47A24,24,0,0,0,153,47L124,76" />
    </>
  ),
  unknown: (
    <>
      <path d="M88,128h80" />
      <circle cx="128" cy="128" r="96" />
    </>
  ),
};

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${STATUS[status].text}`}>
      <svg
        aria-hidden
        viewBox="0 0 256 256"
        fill="none"
        stroke="currentColor"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[18px] shrink-0"
      >
        {SHAPES[status]}
      </svg>
      {STATUS[status].label}
    </span>
  );
}
