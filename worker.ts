import type { ExportedHandler } from "@cloudflare/workers-types";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- made by `yarn build`.
import handler from "./.open-next/worker.js";
import { runChecks } from "./src/checker/run";

export default {
  fetch: handler.fetch,
  scheduled: (controller, env) => runChecks(env, controller.scheduledTime),
} satisfies ExportedHandler<CloudflareEnv>;
