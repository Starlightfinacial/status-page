import type { Metadata } from "next";
import { Suspense } from "react";

import { AutoRefresh } from "@/components/AutoRefresh";
import { IncidentList } from "@/components/IncidentList";
import { LocalTime } from "@/components/LocalTime";
import { ServiceCard } from "@/components/ServiceCard";
import { getStatus, type Status } from "@/lib/status";
import { STATUS } from "@/lib/statusStyles";

/** Puts the current status in the tab as a coloured dot, for anyone keeping the page open. */
export async function generateMetadata(): Promise<Metadata> {
  const status = await getStatus();
  const { hex } = STATUS[status?.overall ?? "unknown"];
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="${hex}"/></svg>`;
  return {
    icons: { icon: { url: `data:image/svg+xml,${encodeURIComponent(icon)}`, type: "image/svg+xml" } },
  };
}

export default function StatusPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 pt-12 pb-10 sm:pt-20">
      <Suspense fallback={<Loading />}>
        <LiveStatus />
      </Suspense>
      <AutoRefresh />
    </div>
  );
}

async function LiveStatus() {
  const status = await getStatus();

  if (!status) {
    return (
      <Headline status="unknown">The latest checks won&apos;t load. This doesn&apos;t mean anything is down.</Headline>
    );
  }

  const { overall, stopped, checkedAt, services, incidents, loadedAt } = status;

  return (
    <>
      <Headline status={overall}>
        {services.length === 0 ? (
          "No sites are being checked yet."
        ) : checkedAt === null ? (
          "Waiting for the first check."
        ) : overall === "unknown" && stopped ? (
          <>
            Checks have stopped reporting. The last one was <LocalTime time={checkedAt} />.
          </>
        ) : null}
      </Headline>

      {services.length > 0 && (
        <section aria-labelledby="services" className="mt-12">
          <h2 id="services" className="sr-only">
            Services
          </h2>
          <ul className="space-y-3">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                ongoing={incidents.filter(
                  ({ service: name, resolvedAt }) => name === service.name && resolvedAt === null,
                )}
                loadedAt={loadedAt}
                startOpen={services.length === 1}
              />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="incidents" className="mt-14">
        <h2 id="incidents" className="text-xl font-semibold tracking-tight">
          Incidents
        </h2>
        <IncidentList incidents={incidents} loadedAt={loadedAt} />
      </section>
    </>
  );
}

/** The words never change. The full stop from the wordmark takes the colour of the current status. */
function Headline({ status, children }: { status: Status; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className={`absolute -top-44 left-[8%] -z-10 h-[420px] w-[620px] max-w-full rounded-full blur-[120px] transition-colors duration-1000 ${STATUS[status].glow}`}
      />
      <h1 className="max-w-3xl text-[44px] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-[76px]">
        Service status
        <span aria-hidden className={`ml-[0.06em] inline-block size-[0.2em] rounded-full ${STATUS[status].fill}`} />
      </h1>
      {children && <p className="mt-4 text-zinc-600 dark:text-zinc-400">{children}</p>}
    </div>
  );
}

function Loading() {
  const block = "rounded bg-zinc-100 dark:bg-zinc-900";
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading status</span>
      <div className={`h-[45px] w-full max-w-2xl sm:h-[78px] ${block}`} />
      <div className={`mt-12 h-80 rounded-2xl ${block}`} />
    </div>
  );
}
