const LABELS = {
  resolved: { text: "Resolved", color: "#059669" },
  monitoring: { text: "Monitoring", color: "#2563eb" },
  degraded: { text: "Degraded", color: "#b45309" },
  outage: { text: "Outage", color: "#dc2626" },
};

export type Alert = {
  name: string;
  status: keyof typeof LABELS;
  message: string;
  /** Technical cause, such as "HTTP 503". */
  reason?: string;
  url?: string;
};

function formatTime(time: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-AU", {
      timeZone,
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(time);
  } catch {
    // A mistyped time zone mustn't stop the alert.
    return formatTime(time, "UTC");
  }
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

/** The subject, HTML and plain text for one or more status changes. */
export function alertEmail(
  alerts: Alert[],
  now: number,
  { timeZone, siteName, statusUrl }: { timeZone: string; siteName: string; statusUrl: string },
) {
  const titles = alerts.map(({ name, status }) => `${LABELS[status].text}: ${name}`);
  const details = alerts.map(({ reason, url }) =>
    [
      ["Time", formatTime(now, timeZone)],
      ["Reason", reason],
      ["Address", url?.replace(/^https?:\/\//i, "")],
    ].filter((row): row is [string, string] => Boolean(row[1])),
  );

  const text = alerts.map(({ message }, i) =>
    [titles[i], message, "", ...details[i].map(([label, value]) => `${label}: ${value}`)].join("\n"),
  );

  // Tables and inline styles, because Outlook ignores most other layout.
  const sections = alerts.map(({ name, status, message }, i) => {
    const rows = details[i].map(
      ([label, value]) =>
        `<tr><td width="72" style="padding:3px 0;color:#71717a">${label}</td><td style="padding:3px 0;word-break:break-all">${escape(value)}</td></tr>`,
    );
    return `<tr><td style="padding:24px 28px;border-bottom:1px solid #e4e4e7">
<div style="font-size:14px;font-weight:600;color:${LABELS[status].color}">&#9679; ${LABELS[status].text}</div>
<div style="padding:6px 0 8px;font-size:22px;line-height:28px;font-weight:600">${escape(name)}</div>
<div style="font-size:15px;line-height:22px;color:#3f3f46">${escape(message)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px;font-size:14px;line-height:20px">${rows.join("")}</table>
</td></tr>`;
  });

  return {
    subject: alerts.length === 1 ? titles[0] : `${alerts.length} status changes: ${titles.join(", ")}`,
    text: [...text, ...(statusUrl ? [`Status page: ${statusUrl}`] : [])].join("\n\n"),
    html: `<!doctype html>
<html lang="en"><body style="margin:0;background:#f4f4f5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#18181b;text-align:left">
<tr><td style="padding:18px 28px;border-bottom:1px solid #e4e4e7;font-size:15px"><strong>${escape(siteName)}.</strong> Status</td></tr>
${sections.join("\n")}
${statusUrl ? `<tr><td style="padding:20px 28px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#18181b;border-radius:8px;padding:10px 18px"><a href="${escape(statusUrl)}" style="color:#ffffff;font-size:14px;font-weight:600;text-decoration:none">View status page</a></td></tr></table></td></tr>` : ""}
</table>
</td></tr></table>
</body></html>`,
  };
}
