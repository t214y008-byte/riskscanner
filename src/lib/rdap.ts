import type { RdapData } from "./scoring";

export async function fetchRdap(domain: string): Promise<RdapData | null> {
  try {
    const url = domain.endsWith(".jp")
      ? `https://rdap.jprs.jp/domain/${domain}`
      : `https://rdap.org/domain/${domain}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const d = await r.json();
    let reg: Date | null = null;
    for (const ev of d.events || []) {
      if (ev.eventAction === "registration") { reg = new Date(ev.eventDate); break; }
    }
    const ageDays = reg ? Math.floor((Date.now() - reg.getTime()) / 86400000) : null;
    return {
      registered: reg?.toLocaleDateString("ja-JP") || "不明",
      ageDays,
      ageYears: ageDays ? (ageDays / 365).toFixed(1) : null,
      registrar: d.entities?.[0]?.vcardArray?.[1]?.find((v: string[]) => v[0] === "fn")?.[3] || "不明",
      status: d.status || [],
      tld: domain.split(".").pop()!.toLowerCase(),
    };
  } catch {
    return null;
  }
}
