// ─── 共通デザイントークン ───
export const D = {
  // カラー
  primary: "#1579C0",
  primaryDark: "#0F5F8F",
  green: "#3AA131",
  bg: "#F2F6FA",
  surface: "#fff",
  border: "#E5E7EB",
  borderLight: "#E8E8E8",
  // テキスト階層（#999以下は使わない）
  h: "#111",       // 見出し
  t: "#222",       // 小見出し
  body: "#555",    // 本文
  sub: "#666",     // 補足
  cap: "#888",     // キャプション
  // リスク色
  danger: "#DC3545",
  warn: "#E8A020",
  safe: "#16a34a",
  dangerLight: "#FEF2F2",
  warnLight: "#FFFBEB",
  safeLight: "#F0FDF4",
  // その他
  yellow: "#FFD666",
  purple: "#7c3aed",
  purpleLight: "#f5f3ff",
  cyan: "#0891b2",
  cyanLight: "#ecfeff",
  accentLight: "#EDF2F6",
} as const;

// 後方互換（結果ページ等で使用中）
export const C = {
  bg: D.bg, surface: D.surface, border: D.border, borderLight: D.borderLight,
  text: D.h, sub: D.body, muted: D.cap,
  accent: D.primary, accentHover: D.primaryDark, accentLight: D.accentLight,
  danger: D.danger, dangerLight: D.dangerLight,
  warn: D.warn, warnLight: D.warnLight,
  safe: D.safe, safeLight: D.safeLight,
  purple: D.purple, purpleLight: D.purpleLight,
  cyan: D.cyan, cyanLight: D.cyanLight,
  radius: "12px", radiusSm: "8px",
  shadow: "0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)",
  shadowMd: "0 4px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
} as const;

export const RISK_CFG = {
  high:   { color: D.danger, light: D.dangerLight, border: "#fecaca", label: "要注意",   icon: "▲" },
  medium: { color: D.warn,   light: D.warnLight,   border: "#fde68a", label: "注意",     icon: "◆" },
  low:    { color: D.safe,   light: D.safeLight,   border: "#bbf7d0", label: "問題なし", icon: "●" },
} as const;

/** 詐欺的な特徴（ブランド偽装・詐欺パターン・ハードルール）があるかを判定 */
export function isFraudulent(ai?: { brand_impersonation?: boolean; japan_scam_pattern?: string | null }, hardRule?: string | null): boolean {
  if (hardRule) return true; // Safe Browsing / 国民生活センター
  if (ai?.brand_impersonation) return true;
  if (ai?.japan_scam_pattern) return true;
  return false;
}

/** スコアとリスク性質からレターグレードを返す */
export function riskGrade(score: number, fraud?: boolean): { grade: string; label: string; desc: string; color: string; bg: string; border: string } {
  if (score <= 25) return { grade: "A", label: "問題なし", desc: "長期運営・特商法あり・信頼できる実績が確認されました", color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" };
  if (score <= 45) return { grade: "B", label: "概ね安全", desc: "目立った問題は検出されていませんが、利用前に運営情報の確認を推奨します", color: "#15803d", bg: "#f0fdf4", border: "#bbf7d0" };
  if (score <= 69) return { grade: "C", label: "注意が必要", desc: "複数の注意点が検出されています。特商法の記載や運営情報をよく確認してください", color: "#d97706", bg: "#fffbeb", border: "#fde68a" };
  if (score <= 84) {
    return fraud
      ? { grade: "D", label: "リスクあり", desc: "フィッシングや偽装サイトの可能性があります。個人情報の入力は控えてください", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" }
      : { grade: "D", label: "リスクあり", desc: "複数のリスク要因が検出されています。利用には十分ご注意ください", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" };
  }
  return fraud
    ? { grade: "E", label: "高リスク", desc: "詐欺・偽装サイトの強い疑いがあります。アクセスおよび取引は推奨しません", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" }
    : { grade: "E", label: "高リスク", desc: "多数のリスク要因が検出されています。利用・取引には十分ご注意ください", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" };
}

export const SRC_CFG: Record<string, { label: string; color: string; light: string }> = {
  kokusen:       { label: "国民生活センター", color: D.purple,  light: D.purpleLight },
  community:     { label: "ユーザー報告",    color: D.cyan,    light: D.cyanLight },
  rdap:          { label: "RDAP",            color: D.safe,    light: D.safeLight },
  server:        { label: "IPアドレス",       color: D.cyan,    light: D.cyanLight },
  web:           { label: "Web検索",          color: D.primary, light: D.accentLight },
  site:          { label: "サイト記載",       color: D.warn,    light: D.warnLight },
  ai:            { label: "AI推測",           color: D.cap,     light: D.bg },
  ssl:           { label: "SSL証明書",        color: "#0d9488", light: "#f0fdfa" },
  safebrowsing:  { label: "Safe Browsing",    color: D.danger,  light: D.dangerLight },
};

export const VERDICTS = [
  { id: "safe",   label: "安全だった",   color: D.safe,   bg: D.safeLight,   border: "#bbf7d0" },
  { id: "danger", label: "危険だと思う", color: D.danger, bg: D.dangerLight, border: "#fecaca" },
] as const;

export const REASON_TAGS: Record<string, string[]> = {
  danger: ["フィッシング", "偽ショッピング", "SMS誘導", "マルウェア", "ブランド偽装", "その他"],
  safe:   ["実際に購入した", "公式サイトと確認済み", "長年利用している", "その他"],
};

export const SIMILAR = [
  { name: "ScamAdviser",      desc: "世界最大級のサイト信頼性チェッカー",        url: "https://www.scamadviser.com", af: false, tag: "海外定番" },
  { name: "詐欺チェッカー",   desc: "日本語対応リスク診断ツール",                url: "https://checker.miyabull.jp",  af: false, tag: "日本語対応" },
  { name: "gred",             desc: "フィッシングやマルウェアの検出に強い",        url: "https://check.gred.jp",       af: false, tag: "マルウェア検出" },
  { name: "Google透明性レポート", desc: "Google公式のセーフブラウジング診断",      url: "https://transparencyreport.google.com/safe-browsing/search", af: false, tag: "Google公式" },
  { name: "国民生活センター", desc: "消費者被害の相談・悪質サイト情報",            url: "https://www.kokusen.go.jp",   af: false, tag: "公的機関" },
  { name: "警察庁サイバー犯罪対策", desc: "サイバー犯罪の通報・相談窓口",        url: "https://www.npa.go.jp/bureau/cyber/index.html", af: false, tag: "通報窓口" },
] as const;

export const DAILY_LIMIT = 3;

// TLD リスク・信頼判定（scoring.ts, calc-axes.ts で共用）
export const RISKY_TLDS = ["xyz", "top", "info", "click", "loan", "work", "online", "fun", "space"];
export const TRUSTED_SFX = ["co.jp", "or.jp", "go.jp", "ac.jp", "ne.jp"];
