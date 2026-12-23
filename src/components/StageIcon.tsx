import type { ReactNode } from "react";

import type { IncidentUpdate } from "@/lib/status";
import { STATUS } from "@/lib/statusStyles";

export const STAGE_LABEL: Record<IncidentUpdate["status"], string> = {
  reported: "Investigating",
  investigating: "Update",
  identified: "Fix deployed",
  maintenance: "Maintenance",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

/** Also the icon of the Maintenance status. */
export const WRENCH =
  "M104,126.94a64,64,0,0,1,80-90.29L144,80l5.66,26.34L176,112l43.35-40a64,64,0,0,1-90.29,80L73,217A24,24,0,0,1,39,183Z";

/** Phosphor icons: magnifying glass, megaphone, first aid kit, wrench, heartbeat and check. */
const SHAPES: Record<IncidentUpdate["status"], ReactNode> = {
  reported: (
    <>
      <circle cx="112" cy="112" r="80" />
      <path d="M168.57,168.57,224,224" />
    </>
  ),
  investigating: (
    <>
      <path d="M160,80V200.67a8,8,0,0,0,3.56,6.65l11,7.33a8,8,0,0,0,12.2-4.72L200,160" />
      <path d="M40,200a8,8,0,0,0,13.15,6.12C105.55,162.16,160,160,160,160h40a40,40,0,0,0,0-80H160S105.55,77.84,53.15,33.89A8,8,0,0,0,40,40Z" />
    </>
  ),
  identified: (
    <>
      <rect x="32" y="64" width="192" height="144" rx="8" />
      <path d="M168,64V48a16,16,0,0,0-16-16H104A16,16,0,0,0,88,48V64" />
      <path d="M128,112v48M152,136H104" />
    </>
  ),
  maintenance: <path d={WRENCH} />,
  monitoring: (
    <>
      <path d="M32,136H72l16-24,32,48,16-24h24" />
      <path d="M24,104c0-.67,0-1.33,0-2A54,54,0,0,1,78,48c22.59,0,41.94,12.31,50,32,8.06-19.69,27.41-32,50-32a54,54,0,0,1,54,54c0,66-104,122-104,122s-42-22.6-72.58-56" />
    </>
  ),
  resolved: <path d="M40,144l56,56L224,72" />,
};

/** The stage's icon in a circle. Decorative, so write its name beside it, at least for screen readers. */
export function StageIcon({ stage, className = "" }: { stage: IncidentUpdate["status"]; className?: string }) {
  return (
    <span
      aria-hidden
      className={`${className} flex size-7 items-center justify-center rounded-full border ${
        stage === "resolved"
          ? `border-current/40 ${STATUS.operational.text}`
          : "border-black/[.15] text-zinc-600 dark:border-white/[.2] dark:text-zinc-300"
      }`}
    >
      <svg
        viewBox="0 0 256 256"
        fill="none"
        stroke="currentColor"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        {SHAPES[stage]}
      </svg>
    </span>
  );
}
