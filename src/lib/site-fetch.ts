import { resolve } from "dns/promises";

/**
 * 対象サイトのHTMLを取得し、分析用に要約する
 */

// SSRF対策: プライベートIP・ループバックへのリクエストをブロック
async function assertPublicDomain(domain: string): Promise<void> {
  let addresses: string[];
  try {
    addresses = await resolve(domain);
  } catch {
    return; // DNS解決失敗は fetchSiteContent 側で処理される
  }
  for (const ip of addresses) {
    if (
      ip.startsWith("127.") ||
      ip.startsWith("10.") ||
      ip.startsWith("0.") ||
      ip.startsWith("192.168.") ||
      ip.startsWith("169.254.") ||
      ip === "::1" ||
      ip.startsWith("fc") ||
      ip.startsWith("fd") ||
      ip.startsWith("fe80") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
    ) {
      throw new Error("SSRF_BLOCKED: プライベートIPアドレスへのアクセスはブロックされています");
    }
  }
}

/** HTMLからタイトルとテキスト抜粋を抽出 */
function extractBasic(html: string): { title: string; stripped: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim().slice(0, 200) : "";
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);
  return { title, stripped };
}

export interface SiteFetchResult {
  html: string;       // 切り詰めたHTML（トークン節約・AI用）
  rawHtml: string;    // 生HTML（脅威スキャン用）
  title: string;
  hasSSL: boolean;
  redirectUrl: string | null;
  statusCode: number;
  error: string | null;
}

export async function fetchSiteContent(domain: string): Promise<SiteFetchResult> {
  const url = `https://${domain}`;
  try {
    await assertPublicDomain(domain);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RiskScanner/1.0)",
        "Accept": "text/html",
        "Accept-Language": "ja,en;q=0.5",
      },
      redirect: "follow",
    });
    clearTimeout(timeout);

    // エンコーディング検出・変換
    const buf = Buffer.from(await res.arrayBuffer());
    const rawHtml = buf.toString("utf8");
    const charsetMatch = rawHtml.match(/charset=["']?([^"';\s>]+)/i) ||
      (res.headers.get("content-type") || "").match(/charset=([^;\s]+)/i);
    let html = rawHtml;
    if (charsetMatch) {
      const cs = charsetMatch[1].toLowerCase().replace("shift_jis", "shift-jis");
      if (cs !== "utf-8" && cs !== "utf8") {
        try {
          html = new TextDecoder(cs).decode(buf);
        } catch { /* utf8のまま */ }
      }
    }

    const { title, stripped } = extractBasic(html);

    // リンクから特商法ページを探す
    const links = html.match(/<a[^>]*href=["'][^"']*["'][^>]*>[\s\S]*?<\/a>/gi) || [];
    const relevantLinks = links
      .filter(l => /特定商取引|特商法|tokusho|privacy|company|about|law/i.test(l))
      .map(l => {
        const href = l.match(/href=["']([^"']*)["']/)?.[1] || "";
        const text = l.replace(/<[^>]+>/g, "").trim();
        return `${text}: ${href}`;
      })
      .slice(0, 10)
      .join("\n");

    // メタ情報抽出
    const metas = html.match(/<meta[^>]+>/gi) || [];
    const metaInfo = metas
      .filter(m => /description|keywords|og:/i.test(m))
      .map(m => m.replace(/\s+/g, " ").trim())
      .slice(0, 5)
      .join("\n");

    const redirectUrl = res.url !== url ? res.url : null;

    return {
      html: `[タイトル] ${title}\n[メタ情報]\n${metaInfo}\n[関連リンク]\n${relevantLinks}\n[本文抜粋]\n${stripped}`,
      rawHtml: html.slice(0, 200000),
      title,
      hasSSL: res.url.startsWith("https://"),
      redirectUrl,
      statusCode: res.status,
      error: null,
    };
  } catch (e) {
    // HTTPSで失敗したらHTTPも試す
    try {
      const httpUrl = `http://${domain}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(httpUrl, {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; RiskScanner/1.0)", "Accept": "text/html" },
        redirect: "follow",
      });
      clearTimeout(timeout);
      const html = await res.text();
      const { title, stripped } = extractBasic(html);

      return {
        html: `[タイトル] ${title}\n[本文抜粋]\n${stripped}`,
        rawHtml: html.slice(0, 200000),
        title,
        hasSSL: false,
        redirectUrl: res.url !== httpUrl ? res.url : null,
        statusCode: res.status,
        error: "HTTPS接続不可、HTTP接続で取得",
      };
    } catch {
      return {
        html: "",
        rawHtml: "",
        title: "",
        hasSSL: false,
        redirectUrl: null,
        statusCode: 0,
        error: `サイトに接続できません: ${(e as Error).message}`,
      };
    }
  }
}
