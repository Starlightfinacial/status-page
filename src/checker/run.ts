import { sendAlerts } from "./alerts";
import { checkService } from "./check";
import { getServices, isPaused } from "./services";
import { saveResults } from "./store";

/** Checks every site and stores the results. Cron runs it once a minute. */
export async function runChecks(env: CloudflareEnv, scheduledAt: number) {
  const services = await getServices(env.DB);
  if (!services.length) return;
  const results = await Promise.all(services.map(checkService));
  for (const { service, status, reason } of results) {
    if (status !== "operational") console.warn(`${service} is ${status}: ${reason}`);
  }
  const now = Date.now();
  const paused = new Set(services.filter(isPaused).map(({ id }) => id));
  await saveResults(env, results, paused, now, scheduledAt);
  await sendAlerts(env, services, results, now);
}
