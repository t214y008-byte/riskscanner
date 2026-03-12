import type { AiResult, RdapData, ServerData, ScoringResult, ReviewEntry } from "./scoring";
import { RISKY_TLDS, TRUSTED_SFX } from "./constants";

export interface AxisDetail {
  factor: string;
  value: string;
  effect: "+" | "-" | "0";
}

export interface Axis {
  label: string;
  value: number;
}

export interface AxisWithDetails extends Axis {
  details: AxisDetail[];
}

export function calcAxes(ai: AiResult, rdap: RdapData | null, server: ServerData | null, scoring: ScoringResult, reviews: ReviewEntry[], sslType?: string): AxisWithDetails[] {
  // ── 運営実績 ──
  const trustDetails: AxisDetail[] = [];
  let trust = 0.5;
  if (ai.is_listed === true) {
    trust = 1;
    trustDetails.push({ factor: "上場企業・主要サービス", value: "該当", effect: "+" });
  } else if (rdap?.ageDays != null) {
    const years = (rdap.ageDays / 365).toFixed(1);
    if (rdap.ageDays > 365 * 5) { trust = 0.95; trustDetails.push({ factor: "ドメイン登録", value: `${years}年（長期運営）`, effect: "+" }); }
    else if (rdap.ageDays > 365 * 2) { trust = 0.75; trustDetails.push({ factor: "ドメイン登録", value: `${years}年`, effect: "+" }); }
    else if (rdap.ageDays > 365) { trust = 0.55; trustDetails.push({ factor: "ドメイン登録", value: `${years}年`, effect: "0" }); }
    else if (rdap.ageDays > 90) { trust = 0.35; trustDetails.push({ factor: "ドメイン登録", value: `${years}年（短期）`, effect: "-" }); }
    else { trust = 0.15; trustDetails.push({ factor: "ドメイン登録", value: `${years}年（非常に新しい）`, effect: "-" }); }
  } else {
    trustDetails.push({ factor: "ドメイン登録", value: "不明", effect: "0" });
  }

  // ── 法的表記 ──
  const legalDetails: AxisDetail[] = [];
  let legal = 0.5;
  if (ai.tokushoho === "present") {
    legal = 0.85;
    legalDetails.push({ factor: "特商法表記", value: "あり", effect: "+" });
  } else if (ai.tokushoho === "absent") {
    legal = 0.15;
    legalDetails.push({ factor: "特商法表記", value: "なし", effect: "-" });
  } else {
    legalDetails.push({ factor: "特商法表記", value: "不明", effect: "0" });
  }

  // ── 技術安全性 ──
  const techDetails: AxisDetail[] = [];
  let tech = 0.5;
  const ssl = sslType || ai.ssl;
  if (ssl === "ev") { tech = 0.9; techDetails.push({ factor: "SSL証明書", value: "EV（最高レベル）", effect: "+" }); }
  else if (ssl === "ov") { tech = 0.75; techDetails.push({ factor: "SSL証明書", value: "OV", effect: "+" }); }
  else if (ssl === "dv") { tech = 0.55; techDetails.push({ factor: "SSL証明書", value: "DV（標準）", effect: "0" }); }
  else if (ssl === "invalid") { tech = 0.15; techDetails.push({ factor: "SSL証明書", value: "無効", effect: "-" }); }
  else { techDetails.push({ factor: "SSL証明書", value: "不明", effect: "0" }); }
  if (server) {
    if (server.countryCode === "JP") {
      tech = Math.min(1, tech + 0.1);
      techDetails.push({ factor: "サーバー所在地", value: "日本", effect: "+" });
    } else {
      tech = Math.max(0, tech - 0.1);
      techDetails.push({ factor: "サーバー所在地", value: server.country, effect: "-" });
    }
  }
  if (TRUSTED_SFX.some(t => ai.domain?.endsWith("." + t))) {
    tech = Math.min(1, tech + 0.1);
    techDetails.push({ factor: "TLD", value: `.${rdap?.tld || "co.jp"}（信頼性高）`, effect: "+" });
  } else if (rdap && RISKY_TLDS.includes(rdap.tld)) {
    tech = Math.max(0, tech - 0.15);
    techDetails.push({ factor: "TLD", value: `.${rdap.tld}（リスク高）`, effect: "-" });
  } else if (rdap) {
    techDetails.push({ factor: "TLD", value: `.${rdap.tld}`, effect: "0" });
  }
  if (ai.brand_impersonation) { tech = Math.max(0.05, tech - 0.3); techDetails.push({ factor: "ブランド偽装", value: "検出", effect: "-" }); }
  if (ai.japan_scam_pattern) { tech = Math.max(0.05, tech - 0.2); techDetails.push({ factor: "詐欺パターン", value: ai.japan_scam_pattern, effect: "-" }); }

  // ── 外部評判 ──
  const repDetails: AxisDetail[] = [];
  let reputation = 0.5;
  if (scoring.hardRule === "kokusen") {
    reputation = 0.02;
    repDetails.push({ factor: "国民生活センター", value: "登録あり", effect: "-" });
  } else if (ai.reputation === "positive") {
    reputation = 0.9;
    repDetails.push({ factor: "Web上の評判", value: "良好", effect: "+" });
  } else if (ai.reputation === "negative") {
    reputation = 0.15;
    repDetails.push({ factor: "Web上の評判", value: "否定的", effect: "-" });
  } else if (ai.reputation === "neutral") {
    reputation = 0.6;
    repDetails.push({ factor: "Web上の評判", value: "中立", effect: "0" });
  } else {
    repDetails.push({ factor: "Web上の評判", value: "不明", effect: "0" });
  }
  if (ai.brand_impersonation) { reputation = Math.max(0.02, reputation - 0.4); repDetails.push({ factor: "ブランド偽装", value: "検出", effect: "-" }); }
  if (reviews.length >= 3) {
    const safeRatio = reviews.filter(r => r.verdict === "safe").length / reviews.length;
    reputation = reputation * 0.6 + safeRatio * 0.4;
    repDetails.push({ factor: "ユーザーレビュー", value: `${reviews.length}件（安全${Math.round(safeRatio * 100)}%）`, effect: safeRatio > 0.5 ? "+" : "-" });
  }

  // ── 透明性 ──
  const transDetails: AxisDetail[] = [];
  let transparency = 0.3;
  const op = ai.operator;
  if (op?.company_name && op.company_name !== "不明" && op.company_name !== "") {
    transparency += 0.2;
    transDetails.push({ factor: "会社名", value: op.company_name, effect: "+" });
  } else {
    transDetails.push({ factor: "会社名", value: "不明", effect: "-" });
  }
  if (op?.address && op.address !== "不明" && op.address !== "") {
    transparency += 0.15;
    transDetails.push({ factor: "所在地", value: "開示あり", effect: "+" });
  } else {
    transDetails.push({ factor: "所在地", value: "不明", effect: "-" });
  }
  if (op?.founded && op.founded !== "不明" && op.founded !== "") {
    transparency += 0.1;
    transDetails.push({ factor: "設立年", value: op.founded, effect: "+" });
  }
  if (op?.is_listed_exchange) {
    transparency += 0.2;
    transDetails.push({ factor: "上場区分", value: op.is_listed_exchange, effect: "+" });
  }
  if (ai.is_listed === true && !op?.is_listed_exchange) {
    transparency += 0.15;
    transDetails.push({ factor: "上場・主要企業", value: "該当", effect: "+" });
  }
  transparency = Math.min(1, Math.max(0, transparency));

  return [
    { label: "運営実績", value: trust, details: trustDetails },
    { label: "法的表記", value: legal, details: legalDetails },
    { label: "技術安全性", value: tech, details: techDetails },
    { label: "外部評判", value: reputation, details: repDetails },
    { label: "透明性", value: transparency, details: transDetails },
  ];
}

/** 5段階スコアの数値を返す（例: 0.65 → "3.3"） */
export function calcAxesValues(ai: AiResult, rdap: RdapData | null, server: ServerData | null, scoring: ScoringResult, reviews: ReviewEntry[], sslType?: string): number[] {
  return calcAxes(ai, rdap, server, scoring, reviews, sslType).map(a => a.value);
}
