import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";

import { getServices } from "@/checker/services";
import { verifyAccess } from "@/lib/verifyAccess";

/** The signed-in person's email, or null if they can't be here. Nobody can until Cloudflare Access is set up. */
export async function getAdmin() {
  const token = (await headers()).get("cf-access-jwt-assertion");
  // `next dev` only runs on our own machines, where there's no Cloudflare Access.
  if (process.env.NODE_ENV === "development") return "this computer";
  const { ACCESS_TEAM_DOMAIN: teamDomain, ACCESS_AUD: audience } = getCloudflareContext().env;
  if (!token || !teamDomain || !audience) return null;
  return verifyAccess(token, { teamDomain, audience });
}

export type Site = { id: string; name: string; url: string; description: string };

/** Every site with its address, which isn't public: only for someone `getAdmin` let in. */
export async function getSites(): Promise<Site[]> {
  const services = await getServices(getCloudflareContext().env.DB);
  return services.map(({ id, name, url, description }) => ({ id, name, url, description }));
}
