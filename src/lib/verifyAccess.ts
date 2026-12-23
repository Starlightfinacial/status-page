type Settings = { teamDomain: string; audience: string };
type Key = JsonWebKey & { kid: string };

/** Cloudflare Access's signing keys, kept for as long as this Worker instance lives. */
const keys = new Map<string, Key>();

/**
 * Who Cloudflare Access says this is, from the token it adds to every request it lets through, or null if the token
 * isn't genuine, current and meant for this page. Access must be checked here too, as its rules don't cover every
 * address this Worker answers on.
 */
export async function verifyAccess(token: string, { teamDomain, audience }: Settings, now = Date.now()) {
  try {
    const [header, payload, signature, ...rest] = token.split(".");
    if (!signature || rest.length) return null;
    const { alg, kid } = decode(header) as { alg?: string; kid?: string };
    if (alg !== "RS256" || !kid) return null;

    const issuer = `https://${teamDomain}`;
    const key = await signingKey(issuer, kid);
    if (!key) return null;
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const genuine = await crypto.subtle.verify(
      algorithm.name,
      await crypto.subtle.importKey("jwk", { kty: key.kty, n: key.n, e: key.e }, algorithm, false, ["verify"]),
      bytes(signature),
      new TextEncoder().encode(`${header}.${payload}`),
    );
    if (!genuine) return null;

    const { aud, iss, exp, nbf, email } = decode(payload) as Record<string, unknown>;
    const seconds = now / 1000;
    if (iss !== issuer || !(Array.isArray(aud) ? aud : [aud]).includes(audience)) return null;
    if (typeof exp !== "number" || exp <= seconds) return null;
    if (typeof nbf === "number" && nbf > seconds + 60) return null;
    return typeof email === "string" && email ? email : null;
  } catch (error) {
    console.warn("Couldn't verify a Cloudflare Access token.", error);
    return null;
  }
}

/** Cloudflare changes its keys every few weeks, so an unfamiliar one means fetching them again. */
async function signingKey(issuer: string, kid: string) {
  const id = `${issuer} ${kid}`;
  if (!keys.has(id)) {
    const response = await fetch(`${issuer}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5_000) });
    if (!response.ok) throw new Error(`Cloudflare Access answered ${response.status}`);
    const certs = (await response.json()) as { keys: Key[] };
    for (const key of certs.keys) keys.set(`${issuer} ${key.kid}`, key);
  }
  return keys.get(id);
}

const bytes = (part: string) =>
  Uint8Array.from(atob(part.replaceAll("-", "+").replaceAll("_", "/")), (character) => character.charCodeAt(0));

const decode = (part: string): unknown => JSON.parse(new TextDecoder().decode(bytes(part)));
