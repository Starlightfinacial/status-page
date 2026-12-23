/**
 * What visitors read at each stage of an incident. None of it says what broke: that's in the `reason`, which only goes
 * to our logs and alert emails.
 */
export const messages = {
  // Posted by the checker when it finds a problem.
  investigating: (name: string) =>
    `We are investigating reports of an issue affecting ${name}. Some users may experience service interruptions or degraded functionality. Our technical team is working to identify the underlying cause and assess the impact. Further updates will be provided as more information becomes available.`,

  // Posted by the checker as an update, when a problem changes before it's over.
  worse: (name: string) =>
    `The issue affecting ${name} is now causing service interruptions. Our technical team is continuing to investigate. We will provide further updates as the investigation progresses.`,
  better: (name: string) =>
    `${name} is responding again, but some users may still experience degraded functionality. Our technical team is continuing to investigate. We will provide further updates as the investigation progresses.`,
  returned: (name: string) =>
    `The issue affecting ${name} has returned. Our technical team is continuing to investigate. We will provide further updates as the investigation progresses.`,

  // Posted when someone sets the service's status by hand.
  maintenance: (name: string) =>
    `${name} is undergoing maintenance. Some users may experience service interruptions or degraded functionality while this work is carried out. We will provide a further update once it is complete.`,
  maintained: (name: string) =>
    `Maintenance on ${name} is complete, and all services have returned to normal operation. We apologise for any disruption this may have caused and appreciate your patience.`,
  offline: (name: string) =>
    `${name} is currently offline and unavailable. We will provide a further update when service is restored.`,

  // Posted by a person, from /admin.
  update: () =>
    "Our technical team is continuing to investigate the issue and conduct further diagnostics. Additional time is required to complete our assessment and determine the appropriate resolution. We will provide further updates as the investigation progresses.",
  fix: (name: string) =>
    `The underlying cause of the issue affecting ${name} has been identified. Our technical team is currently deploying a fix. We will provide further updates as the rollout progresses and service begins to recover.`,

  // Posted by the checker once the service is working again.
  monitoring:
    "A fix has been deployed, and services have returned to normal operation. Our team is continuing to monitor service performance to ensure stability and confirm the issue has been fully resolved.",
  /** For when nobody posted a fix, since a service can recover by itself. */
  monitoringWithoutFix:
    "Services have returned to normal operation. Our team is continuing to monitor service performance to ensure stability and confirm the issue has been fully resolved.",
  resolved: (name: string) =>
    `The issue affecting ${name} has been resolved, and all services have returned to normal operation. We apologise for any disruption this may have caused and appreciate your patience while we worked to restore service.`,
};
