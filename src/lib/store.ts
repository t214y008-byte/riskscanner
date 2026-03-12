import type { ReviewEntry, AiResult, RdapData, ServerData, ScoringResult } from "./scoring";
import type { SSLInfo } from "./ssl-check";
import type { SafeBrowsingResult } from "./safe-browsing";
import type { ThreatFinding } from "./threat-scan";

// ─── ストレージ抽象化（Supabase実装 + インメモリフォールバック） ───

export interface AnalysisPayload {
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  scoring: ScoringResult;
  sslInfo?: SSLInfo | null;
  safeBrowsing?: SafeBrowsingResult | null;
  threatScan?: { findings: ThreatFinding[]; riskScore: number } | null;
}

export interface CachedResult {
  payload: AnalysisPayload;
  cachedAt: number;
}

// キャッシュTTL: 3ヶ月
const CACHE_TTL_MS = 90 * 24 * 3600 * 1000;

// ─── Supabase利用可否の判定 ───
const USE_SUPABASE = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Supabase clientは遅延importで取得（env未設定時にクラッシュしないよう）
async function getSupabase() {
  const { supabase } = await import("./supabase");
  return supabase;
}

// ─── インメモリフォールバック ───
const memCacheStore = new Map<string, CachedResult>();
const memReviewStore = new Map<string, ReviewEntry[]>();
const memRateLimitMap = new Map<string, number>();

// ─── キャッシュストア ───

export async function getCached(domain: string): Promise<CachedResult | null> {
  if (!USE_SUPABASE) {
    return memCacheStore.get(domain) || null;
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("analysis_cache")
    .select("payload, cached_at")
    .eq("domain", domain)
    .single();

  if (error || !data) return null;

  return {
    payload: data.payload as AnalysisPayload,
    cachedAt: new Date(data.cached_at).getTime(),
  };
}

export async function setCached(domain: string, result: CachedResult): Promise<void> {
  if (!USE_SUPABASE) {
    memCacheStore.set(domain, result);
    return;
  }

  const sb = await getSupabase();
  await sb.from("analysis_cache").upsert(
    {
      domain,
      payload: result.payload,
      cached_at: new Date(result.cachedAt).toISOString(),
    },
    { onConflict: "domain" },
  );
}

export function isCacheStale(cached: CachedResult): boolean {
  return Date.now() - cached.cachedAt > CACHE_TTL_MS;
}

/** キャッシュ済みドメイン一覧を返す（キーワード検索用） */
export async function searchCachedDomains(
  query: string,
): Promise<{ domain: string; name: string }[]> {
  if (!USE_SUPABASE) {
    const q = query.toLowerCase();
    const results: { domain: string; name: string }[] = [];

    for (const [domain, cached] of memCacheStore.entries()) {
      const ai = cached.payload.aiResult;
      const name = ai.site_name || ai.site_category || domain;
      const searchable = [
        domain,
        ai.operator?.company_name,
        ai.site_category,
        ai.verdict,
        ai.summary,
        ...(ai.highlights || []),
      ].filter(Boolean).join(" ").toLowerCase();
      if (searchable.includes(q)) {
        results.push({ domain, name });
      }
    }

    return results.slice(0, 10);
  }

  const sb = await getSupabase();
  const pattern = `%${query}%`;

  // まずドメイン名・会社名で検索
  const { data, error } = await sb
    .from("analysis_cache")
    .select("domain, payload")
    .or(`domain.ilike.${pattern},payload->aiResult->>site_name.ilike.${pattern},payload->aiResult->operator->>company_name.ilike.${pattern},payload->aiResult->>site_category.ilike.${pattern},payload->aiResult->>verdict.ilike.${pattern},payload->aiResult->>domain.ilike.${pattern}`)
    .limit(10);

  if (error || !data || data.length === 0) {
    // フォールバック: 全件取得してJavaScriptでフィルタ（少量データ前提）
    const { data: all } = await sb
      .from("analysis_cache")
      .select("domain, payload")
      .limit(100);

    if (!all) return [];

    const q = query.toLowerCase();
    return all
      .filter((row: { domain: string; payload: AnalysisPayload }) => {
        const ai = row.payload.aiResult;
        const searchable = [
          row.domain,
          ai?.operator?.company_name,
          ai?.site_category,
          ai?.verdict,
          ai?.summary,
          ...(ai?.highlights || []),
        ].filter(Boolean).join(" ").toLowerCase();
        return searchable.includes(q);
      })
      .slice(0, 10)
      .map((row: { domain: string; payload: AnalysisPayload }) => ({
        domain: row.domain,
        name:
          row.payload.aiResult?.site_name ||
          row.payload.aiResult?.site_category ||
          row.domain,
      }));
  }

  return data.map((row: { domain: string; payload: AnalysisPayload }) => ({
    domain: row.domain,
    name:
      row.payload.aiResult?.site_name ||
      row.payload.aiResult?.site_category ||
      row.domain,
  }));
}

/** キャッシュ済みドメイン一覧を最新順で返す（人気・最近の診断用） */
export async function getRecentDomains(
  limit = 10,
): Promise<{ domain: string; name: string; cachedAt: number }[]> {
  if (!USE_SUPABASE) {
    const entries = Array.from(memCacheStore.entries())
      .map(([domain, cached]) => ({
        domain,
        name:
          cached.payload.aiResult.operator?.company_name ||
          cached.payload.aiResult.site_category ||
          domain,
        cachedAt: cached.cachedAt,
      }))
      .sort((a, b) => b.cachedAt - a.cachedAt);

    return entries.slice(0, limit);
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("analysis_cache")
    .select("domain, payload, cached_at")
    .order("cached_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row: { domain: string; payload: AnalysisPayload; cached_at: string }) => ({
    domain: row.domain,
    name:
      row.payload.aiResult?.operator?.company_name ||
      row.payload.aiResult?.site_category ||
      row.domain,
    cachedAt: new Date(row.cached_at).getTime(),
  }));
}

/** 最近の診断結果をフルペイロード付きで返す（トップページ用） */
export async function getRecentResults(
  limit = 6,
): Promise<{ domain: string; payload: AnalysisPayload; cachedAt: number }[]> {
  if (!USE_SUPABASE) {
    return Array.from(memCacheStore.entries())
      .map(([domain, cached]) => ({
        domain,
        payload: cached.payload,
        cachedAt: cached.cachedAt,
      }))
      .sort((a, b) => b.cachedAt - a.cachedAt)
      .slice(0, limit);
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("analysis_cache")
    .select("domain, payload, cached_at")
    .order("cached_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row: { domain: string; payload: AnalysisPayload; cached_at: string }) => ({
    domain: row.domain,
    payload: row.payload as AnalysisPayload,
    cachedAt: new Date(row.cached_at).getTime(),
  }));
}

/** 全サイトの平均軸スコアを返す（レーダーチャート比較用） */
export async function getAverageAxes(): Promise<{ values: number[]; count: number } | null> {
  const { calcAxes } = await import("./calc-axes");

  if (!USE_SUPABASE) {
    const entries = Array.from(memCacheStore.values());
    if (entries.length < 3) return null; // データ不足
    const sums = [0, 0, 0, 0, 0];
    for (const cached of entries) {
      const { aiResult, rdap, server, scoring } = cached.payload;
      const axes = calcAxes(aiResult, rdap ?? null, server ?? null, scoring, []);
      axes.forEach((a, i) => { sums[i] += a.value; });
    }
    return { values: sums.map(s => s / entries.length), count: entries.length };
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("analysis_cache")
    .select("payload")
    .limit(200);

  if (error || !data || data.length < 3) return null;

  const sums = [0, 0, 0, 0, 0];
  let count = 0;
  for (const row of data) {
    const p = row.payload as AnalysisPayload;
    if (!p.aiResult || !p.scoring) continue;
    const axes = calcAxes(p.aiResult, p.rdap ?? null, p.server ?? null, p.scoring, []);
    axes.forEach((a, i) => { sums[i] += a.value; });
    count++;
  }
  if (count < 3) return null;
  return { values: sums.map(s => s / count), count };
}

// ─── レビューストア ───

export async function getReviews(domain: string): Promise<ReviewEntry[]> {
  if (!USE_SUPABASE) {
    return memReviewStore.get(domain) || [];
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("reviews")
    .select("verdict, reasons, comment, ts, rating, nickname, relationship")
    .eq("domain", domain)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) return [];

  return data as ReviewEntry[];
}

export async function addReview(domain: string, entry: ReviewEntry): Promise<ReviewEntry[]> {
  if (!USE_SUPABASE) {
    const existing = memReviewStore.get(domain) || [];
    const updated = [entry, ...existing].slice(0, 200);
    memReviewStore.set(domain, updated);
    return updated;
  }

  const sb = await getSupabase();
  await sb.from("reviews").insert({
    domain,
    verdict: entry.verdict,
    reasons: entry.reasons,
    comment: entry.comment,
    ts: entry.ts,
    rating: entry.rating ?? null,
    nickname: entry.nickname ?? null,
    relationship: entry.relationship ?? null,
  });

  // 挿入後に最新のレビュー一覧を返す
  return getReviews(domain);
}

// ─── レート制限 ───

function todayKey(ip: string): string {
  return `${ip}:${new Date().toISOString().slice(0, 10)}`;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function checkRateLimit(ip: string, maxPerDay: number): Promise<boolean> {
  if (!USE_SUPABASE) {
    const count = memRateLimitMap.get(todayKey(ip)) || 0;
    return count >= maxPerDay;
  }

  const sb = await getSupabase();
  const { data, error } = await sb
    .from("rate_limits")
    .select("count")
    .eq("ip", ip)
    .eq("date", todayDate())
    .single();

  if (error || !data) return false;
  return data.count >= maxPerDay;
}

export async function incrementRateLimit(ip: string): Promise<void> {
  if (!USE_SUPABASE) {
    const key = todayKey(ip);
    const count = (memRateLimitMap.get(key) || 0) + 1;
    memRateLimitMap.set(key, count);
    return;
  }

  const sb = await getSupabase();
  const date = todayDate();

  // upsert: 存在すればcountをインクリメント、なければ1で作成
  const { data: existing } = await sb
    .from("rate_limits")
    .select("count")
    .eq("ip", ip)
    .eq("date", date)
    .single();

  if (existing) {
    await sb
      .from("rate_limits")
      .update({ count: existing.count + 1 })
      .eq("ip", ip)
      .eq("date", date);
  } else {
    await sb.from("rate_limits").insert({ ip, date, count: 1 });
  }
}
