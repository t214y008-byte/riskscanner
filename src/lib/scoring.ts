import type { KokusenResult } from "./domain";
import type { SSLInfo } from "./ssl-check";
import type { SafeBrowsingResult } from "./safe-browsing";

// ─── 型定義 ───
export interface Signal {
  label: string;
  effect: string;
  color: string;
  src: string;
  hard?: boolean;
}

export interface ScoringResult {
  finalScore: number;
  finalRisk: "high" | "medium" | "low";
  signals: Signal[];
  hardRule: string | null;
}

export interface RdapData {
  registered: string;
  ageDays: number | null;
  ageYears: string | null;
  registrar: string;
  status: string[];
  tld: string;
}

export interface ServerData {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  isp: string;
  org: string;
  as: string;
}

export interface ReviewEntry {
  verdict: string;
  reasons: string[];
  comment: string;
  ts: number;
  rating?: number;       // 1〜5の星評価
  nickname?: string;     // ニックネーム
  relationship?: string; // 利用関係（例: 購入者、閲覧のみ）
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Alternative {
  name: string;
  url: string;
  desc: string;
  reason: string;
  af?: boolean;
}

export interface AiResult {
  domain: string;
  site_name?: string;
  verdict: string;
  summary: string;
  is_listed: boolean | null;
  tokushoho: "present" | "absent" | "unknown";
  ssl: "ev" | "ov" | "dv" | "invalid" | "unknown";
  brand_impersonation: boolean;
  japan_scam_pattern: string | null;
  scam_signals?: string[];
  reputation: "positive" | "negative" | "neutral" | "unknown";
  ai_adjust: number;
  operator: any;
  checks: any[];
  keywords: string[];
  warnings: string[];
  tips: string[];
  highlights: string[];
  web_voices?: { text: string; source: string; source_url?: string }[];
  site_category?: string;
  alternatives?: Alternative[];
}

// ─── スコアリング ───
import { RISKY_TLDS, TRUSTED_SFX } from "./constants";

export function calcScore(
  ai: AiResult,
  rdap: RdapData | null,
  kokusen: KokusenResult,
  server: ServerData | null,
  reviews: ReviewEntry[],
  isPunycode: boolean,
  sslInfo?: SSLInfo | null,
  safeBrowsing?: SafeBrowsingResult | null,
  threatRiskScore?: number,
): ScoringResult {
  const signals: Signal[] = [];

  // Safe Browsing ハードルール（kokusenと同等）
  if (safeBrowsing && !safeBrowsing.safe) {
    return {
      finalScore: 95,
      finalRisk: "high",
      signals: [{ label: `Google Safe Browsing: ${safeBrowsing.threats.join("・")}`, effect: "確定・高リスク", color: "#c5221f", src: "safebrowsing", hard: true }],
      hardRule: "safebrowsing",
    };
  }

  if (kokusen.hit) {
    return {
      finalScore: 95,
      finalRisk: "high",
      signals: [{ label: kokusen.msg!, effect: "確定・高リスク", color: "#7239ea", src: "kokusen", hard: true }],
      hardRule: "kokusen",
    };
  }

  let score = 40;

  if (isPunycode)          { score += 40; signals.push({ label: "文字偽装ドメイン（IDN/Punycode）", effect: "+40", color: "#c5221f", src: "rdap" }); }
  if (ai.is_listed === true) { score -= 30; signals.push({ label: "上場企業・主要サービス確認済み", effect: "-30", color: "#137333", src: "web" }); }
  if (ai.tokushoho === "present") { score -= 15; signals.push({ label: "特定商取引法の記載あり", effect: "-15", color: "#137333", src: "web" }); }
  else if (ai.tokushoho === "absent") { score += 20; signals.push({ label: "特定商取引法の記載なし", effect: "+20", color: "#c5221f", src: "web" }); }
  else { score += 5; signals.push({ label: "特定商取引法の記載が確認できない", effect: "+5", color: "#b45309", src: "web" }); }

  const isJpTrusted = TRUSTED_SFX.some(s => (ai.domain || "").endsWith("." + s));
  if (isJpTrusted) { score -= 10; signals.push({ label: `信頼性の高いTLD（.${rdap?.tld || "jp"}）`, effect: "-10", color: "#137333", src: "rdap" }); }
  else if (rdap && RISKY_TLDS.includes(rdap.tld)) { score += 15; signals.push({ label: `リスクの高いTLD（.${rdap.tld}）`, effect: "+15", color: "#c5221f", src: "rdap" }); }

  if (rdap?.ageDays != null) {
    if      (rdap.ageDays > 365 * 5) { score -= 20; signals.push({ label: `ドメイン運営${rdap.ageYears}年（長期実績あり）`, effect: "-20", color: "#137333", src: "rdap" }); }
    else if (rdap.ageDays > 365)     { score -= 10; signals.push({ label: `ドメイン運営${rdap.ageYears}年`, effect: "-10", color: "#b45309", src: "rdap" }); }
    else if (rdap.ageDays < 30)      { score += 15; signals.push({ label: `ドメイン取得から${rdap.ageDays}日（30日未満）`, effect: "+15", color: "#b45309", src: "rdap" }); }
    else if (rdap.ageDays < 90)      { score += 8;  signals.push({ label: `ドメイン取得から${rdap.ageDays}日（90日未満）`, effect: "+8",  color: "#b45309", src: "rdap" }); }
  } else {
    score += 10; signals.push({ label: "ドメイン登録情報を取得できない", effect: "+10", color: "#b45309", src: "rdap" });
  }

  // SSL: 実データがあれば優先、なければAI判定を使用
  const sslType = sslInfo ? sslInfo.type : ai.ssl;
  const sslSrc = sslInfo ? "ssl" : "web";
  if (sslType === "ev")          { score -= 10; signals.push({ label: "EV SSL証明書（厳格な企業審査済み）", effect: "-10", color: "#137333", src: sslSrc }); }
  else if (sslType === "ov")     { score -= 5;  signals.push({ label: "OV SSL証明書（組織認証済み）", effect: "-5", color: "#137333", src: sslSrc }); }
  else if (sslType === "dv")     { signals.push({ label: "DV SSL証明書（標準的な暗号化）", effect: "0", color: "#b45309", src: sslSrc }); }
  else if (sslType === "invalid") { score += 25; signals.push({ label: "SSL証明書が無効または未設定", effect: "+25", color: "#c5221f", src: sslSrc }); }
  else if (sslType === "unknown") { score += 5; signals.push({ label: "SSL証明書の種別を確認できない", effect: "+5", color: "#b45309", src: sslSrc }); }
  // SSL有効期限が近い場合
  if (sslInfo?.valid && sslInfo.daysUntilExpiry !== null && sslInfo.daysUntilExpiry < 14) {
    score += 5; signals.push({ label: `SSL証明書の有効期限が残り${sslInfo.daysUntilExpiry}日`, effect: "+5", color: "#b45309", src: "ssl" });
  }

  // サーバー所在地
  if (server) {
    if (server.countryCode === "JP") {
      signals.push({ label: `サーバー所在地: ${server.city || "日本"}（国内）`, effect: "0", color: "#137333", src: "server" });
    } else {
      score += 5; signals.push({ label: `サーバー所在地: ${server.country}（海外）`, effect: "+5", color: "#b45309", src: "server" });
    }
  }

  if (ai.brand_impersonation)    { score += 35; signals.push({ label: "日本の大手ブランド偽装の疑い", effect: "+35", color: "#c5221f", src: "ai" }); }
  if (ai.japan_scam_pattern)     { score += 25; signals.push({ label: `詐欺パターン検出（${ai.japan_scam_pattern}）`, effect: "+25", color: "#c5221f", src: "ai" }); }
  if (ai.reputation === "positive")  { score = Math.max(score - 10, 0); signals.push({ label: "Web検索で良好な評判を確認", effect: "-10", color: "#137333", src: "web" }); }
  else if (ai.reputation === "negative") { score += 15; signals.push({ label: "Web検索で悪評・被害報告を確認", effect: "+15", color: "#c5221f", src: "web" }); }
  else if (ai.reputation === "neutral") { signals.push({ label: "Web検索で目立った評判なし", effect: "0", color: "#b45309", src: "web" }); }

  // 運営者情報
  const opName = ai.operator?.company_name;
  if (!opName || opName === "不明" || opName === "") {
    score += 15; signals.push({ label: "運営者・企業名が確認できない", effect: "+15", color: "#c5221f", src: "web" });
  } else {
    signals.push({ label: `運営者: ${opName}`, effect: "0", color: "#137333", src: ai.operator?.company_source === "site" ? "site" : "web" });
    if (ai.operator?.address && ai.operator.address !== "不明" && ai.operator.address !== "") {
      signals.push({ label: "運営者の所在地が開示されている", effect: "0", color: "#137333", src: ai.operator?.address_source === "site" ? "site" : "web" });
    } else {
      score += 5; signals.push({ label: "運営者の所在地が不明", effect: "+5", color: "#b45309", src: "web" });
    }
  }

  // 文脈的詐欺特徴（scam_signals）
  const scamSigs = ai.scam_signals || [];
  if (scamSigs.length > 0) {
    const scamScore = scamSigs.length >= 4 ? 25 : scamSigs.length >= 2 ? 15 : 8;
    score += scamScore;
    signals.push({ label: `文脈的リスク特徴を${scamSigs.length}件検出（${scamSigs.slice(0, 3).join("・")}${scamSigs.length > 3 ? "等" : ""}）`, effect: `+${scamScore}`, color: scamScore >= 15 ? "#c5221f" : "#b45309", src: "ai" });
  }

  const aiAdj = Math.max(-30, Math.min(30, ai.ai_adjust || 0));
  if (aiAdj !== 0) {
    const aiLabel = aiAdj > 0 ? "AIが追加のリスク要因を検出" : "AIが追加の安全要因を検出";
    score += aiAdj; signals.push({ label: aiLabel, effect: `${aiAdj > 0 ? "+" : ""}${aiAdj}`, color: aiAdj > 0 ? "#b45309" : "#137333", src: "ai" });
  }

  // HTML脅威スキャン結果
  if (threatRiskScore && threatRiskScore > 0) {
    score += threatRiskScore;
    signals.push({ label: "HTML脅威スキャン検出", effect: `+${threatRiskScore}`, color: threatRiskScore >= 15 ? "#c5221f" : "#b45309", src: "site" });
  }

  const total = reviews.length;
  if (total >= 5) {
    const riskC = reviews.filter(r => r.verdict === "danger").length;
    const safeC = total - riskC;
    const ratio = riskC / total;
    if (ratio >= 0.7) { score = Math.min(score + 10, 100); signals.push({ label: `ユーザー報告 ${total}件中${riskC}件がリスク（参考・いち意見）`, effect: "+10（上限）", color: "#b45309", src: "community" }); }
    else if (ratio <= 0.2) { score = Math.max(score - 10, 0); signals.push({ label: `ユーザー報告 ${total}件中${safeC}件が安全（参考・いち意見）`, effect: "-10（上限）", color: "#b45309", src: "community" }); }
  }

  const cap = ai.is_listed === true ? 25 : 100;
  const fs = Math.min(cap, Math.max(0, Math.round(score)));
  if (cap < 100 && score > cap) signals.push({ label: `上場企業のため上限${cap}点に制限`, effect: `上限${cap}点`, color: "#137333", src: "web" });

  return {
    finalScore: fs,
    finalRisk: fs >= 70 ? "high" : fs >= 40 ? "medium" : "low",
    signals,
    hardRule: null,
  };
}

export function scoreComment(score: number, risk: string, _aiVerdict: string): string {
  if (risk === "high" && score >= 85) return `スコア ${score} — 高リスク。アクセスは推奨しません。`;
  if (risk === "high")                return `スコア ${score} — リスクが確認されています。慎重に判断してください。`;
  if (risk === "medium" && score >= 55) return `スコア ${score} — 注意が必要です。利用前に運営情報を確認してください。`;
  if (risk === "medium")              return `スコア ${score} — やや注意が必要です。`;
  if (score <= 15)                    return `スコア ${score} — 信頼性の高いサイトと判断されます。`;
  return `スコア ${score} — 大きな問題は検出されませんでした。`;
}
