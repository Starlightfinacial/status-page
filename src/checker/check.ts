import type { Service } from "./services";

export type Status = "operational" | "degraded" | "outage";
export type Result = {
  service: string;
  name: string;
  status: Status;
  latencyMs: number;
  /** What went wrong, for our logs and alert emails only. */
  reason?: string;
};

const formatMs = (ms: number) => `${ms.toLocaleString("en-AU")} ms`;

const TIMEOUT_MS = 10_000;
const RETRY_DELAY_MS = 3_000;

/** Checks a service, retrying once so a single blip doesn't open an incident. */
export async function checkService(service: Service): Promise<Result> {
  const first = await checkOnce(service);
  if (first.status === "operational") return first;
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return checkOnce(service);
}

export async function checkOnce({ id, name, url, degradedMs }: Service): Promise<Result> {
  const started = Date.now();
  const result = (status: Status, reason?: string): Result => ({
    service: id,
    name,
    status,
    latencyMs: Date.now() - started,
    reason,
  });

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "status-page", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Reading the body also proves the whole response arrived.
    await response.text();
    if (!response.ok) return result("outage", `HTTP ${response.status}`);

    const ok = result("operational");
    if (ok.latencyMs <= degradedMs) return ok;
    return {
      ...ok,
      status: "degraded",
      reason: `Took ${formatMs(ok.latencyMs)}, above the ${formatMs(degradedMs)} limit`,
    };
  } catch (error) {
    return result("outage", error instanceof Error ? error.message : String(error));
  }
}
