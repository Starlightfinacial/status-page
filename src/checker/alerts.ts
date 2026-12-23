import { alertEmail, type Alert } from "./alertEmail";
import type { Result } from "./check";
import type { Service } from "./services";

type Change = { id: number; service: string; state: string; message: string };

/** Emails everyone in `alert_emails` about the incidents that the check at `now` moved to a new stage. */
export async function sendAlerts(env: CloudflareEnv, services: Service[], results: Result[], now: number) {
  const { EMAIL: sender, ALERT_FROM: address, SITE_NAME: siteName, STATUS_URL: statusUrl } = env;
  // Not set up, which is fine.
  if (!sender || !address) return;
  const [changes, recipients] = await env.DB.batch([
    env.DB.prepare(
      `SELECT u.id, i.service, u.status AS state, u.message
       FROM incident_updates u JOIN incidents i ON i.id = u.incident_id WHERE u.created_at = ?1 ORDER BY u.id`,
    ).bind(now),
    env.DB.prepare(`SELECT email, timezone FROM alert_emails ORDER BY email`),
  ]);
  const people = recipients.results as { email: string; timezone: string }[];
  const alerts = (changes.results as Change[]).map(({ service, state, message }): Alert => {
    const { name = service, url } = services.find(({ id }) => id === service) ?? {};
    const result = results.find((result) => result.service === service);
    return {
      name,
      url,
      status:
        state === "monitoring" || state === "resolved" ? state : result?.status === "outage" ? "outage" : "degraded",
      message,
      reason: result?.reason,
    };
  });
  if (!alerts.length || !people.length) return;

  // One each, so an address Cloudflare refuses doesn't stop the others.
  const sent = await Promise.allSettled(
    people.map(({ email, timezone }) => {
      const send = () =>
        sender.send({
          from: { name: `${siteName} Status`, email: address },
          to: email,
          ...alertEmail(alerts, now, { timeZone: timezone, siteName, statusUrl }),
        });
      return send().catch(send);
    }),
  );
  for (const result of sent) {
    if (result.status === "rejected") console.error(`Incident email not sent: ${result.reason}`);
  }
}
