import type { ServerData } from "./scoring";

export async function fetchServerInfo(domain: string): Promise<ServerData | null> {
  try {
    const r = await fetch(
      `http://ip-api.com/json/${domain}?fields=status,country,countryCode,regionName,city,isp,org,as`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!r.ok) return null;
    const d = await r.json();
    if (d.status !== "success") return null;
    return {
      country: d.country,
      countryCode: d.countryCode,
      region: d.regionName,
      city: d.city,
      isp: d.isp,
      org: d.org,
      as: d.as,
    };
  } catch {
    return null;
  }
}
