/** ドメインっぽい文字列かどうか判定 */
export function looksLikeDomain(s: string): boolean {
  return /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(s);
}

// ─── Punycode 検出 & ドメインパース ───
export interface DomainInfo {
  domain: string;
  isPunycode: boolean;
  punycodeWarning: string | null;
}

export function parseDomain(raw: string): DomainInfo {
  const domain = raw.replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim().toLowerCase();
  const isPunycode = domain.includes("xn--");
  let punycodeWarning: string | null = null;
  if (isPunycode) {
    punycodeWarning = "文字偽装ドメイン（IDN）を検出しました";
    for (const b of ["line", "amazon", "rakuten", "docomo", "yahoo", "google", "apple", "paypal", "smbc", "mizuho", "ufj"]) {
      if (domain.includes(b)) {
        punycodeWarning = `「${b.toUpperCase()}」を模倣した文字偽装ドメインを検出しました`;
        break;
      }
    }
  }
  return { domain, isPunycode, punycodeWarning };
}

// ─── 国民生活センター ───
const KOKUSEN_LIST = [
  "amazon-co-jp-confirm.com", "rakuten-security.net", "line-security-check.net",
  "yuucho-card.com", "ntt-docomo-support.net", "sagawa-delivery.info", "yamato-transport.xyz",
];
const KOKUSEN_RE = [
  /amazon-co-jp/i, /rakuten-.*\.(net|xyz|top|info)/i, /docomo-.*\.(net|xyz|top)/i,
  /sagawa-.*\.(xyz|top|info)/i, /yamato-.*\.(xyz|top|info)/i, /yuucho-.*\.net/i, /smbc-.*\.(net|xyz)/i,
];

export interface KokusenResult {
  hit: boolean;
  msg?: string;
}

export function kokusenCheck(d: string): KokusenResult {
  if (KOKUSEN_LIST.includes(d)) return { hit: true, msg: "国民生活センター注意喚起リスト登録済み" };
  for (const r of KOKUSEN_RE) if (r.test(d)) return { hit: true, msg: "日本の大手ブランドを偽装したドメインパターンと一致" };
  return { hit: false };
}
