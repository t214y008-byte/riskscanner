/**
 * HTMLベースの脅威検出（トークン消費ゼロ）
 * site-fetch.ts で取得済みの生HTMLを正規表現で解析する
 */

export interface ThreatFinding {
  type: string;       // 脅威カテゴリ
  label: string;      // 表示用ラベル
  detail: string;     // 詳細説明
  severity: "high" | "medium" | "low";
}

/**
 * 生HTMLを解析して脅威を検出
 * @param rawHtml - fetchで取得した生のHTML文字列
 * @param domain - 対象ドメイン
 * @param redirectUrl - リダイレクト先URL（あれば）
 * @param hasSSL - HTTPS接続できたか
 */
export function scanThreats(
  rawHtml: string,
  domain: string,
  redirectUrl: string | null,
  hasSSL: boolean,
): { findings: ThreatFinding[]; riskScore: number } {
  const findings: ThreatFinding[] = [];
  let riskScore = 0;

  // ─── 1. 不審なリダイレクト ───
  if (redirectUrl) {
    try {
      const redirectHost = new URL(redirectUrl).hostname;
      const originalHost = domain.toLowerCase();
      // 完全に別ドメインへのリダイレクト
      if (redirectHost !== originalHost && !redirectHost.endsWith("." + originalHost)) {
        findings.push({
          type: "redirect",
          label: "別ドメインへのリダイレクト",
          detail: `${domain} → ${redirectHost} にリダイレクトされます`,
          severity: "high",
        });
        riskScore += 10;
      }
    } catch { /* invalid URL */ }
  }

  // ─── 2. meta refreshによる即時リダイレクト ───
  const metaRefresh = rawHtml.match(/<meta[^>]*http-equiv=["']?refresh["']?[^>]*content=["']?\d+;\s*url=([^"'\s>]+)/i);
  if (metaRefresh) {
    const refreshUrl = metaRefresh[1];
    try {
      const refreshHost = new URL(refreshUrl.startsWith("http") ? refreshUrl : `https://${domain}/${refreshUrl}`).hostname;
      if (refreshHost !== domain && !refreshHost.endsWith("." + domain)) {
        findings.push({
          type: "meta_redirect",
          label: "meta refreshによる外部リダイレクト",
          detail: `ページ読み込み時に ${refreshHost} へ自動転送されます`,
          severity: "high",
        });
        riskScore += 10;
      }
    } catch {
      findings.push({
        type: "meta_redirect",
        label: "meta refreshによるリダイレクト検出",
        detail: `転送先: ${refreshUrl}`,
        severity: "medium",
      });
      riskScore += 5;
    }
  }

  // ─── 3. パスワード・クレカ入力フォームの検出 ───
  const passwordFields = (rawHtml.match(/<input[^>]*type=["']?password["']?/gi) || []).length;
  const creditCardPatterns = (rawHtml.match(/(?:card.?number|クレジット|カード番号|cvv|cvc|expir|有効期限|セキュリティコード)/gi) || []).length;

  if (passwordFields > 0 && !hasSSL) {
    findings.push({
      type: "insecure_form",
      label: "HTTP上でのパスワード入力",
      detail: "暗号化されていない接続でパスワード入力欄が検出されました。入力した情報が傍受される危険があります",
      severity: "high",
    });
    riskScore += 15;
  }
  if (creditCardPatterns >= 2 && !hasSSL) {
    findings.push({
      type: "insecure_payment",
      label: "HTTP上でのクレジットカード情報入力",
      detail: "暗号化されていない接続でカード情報の入力欄が検出されました",
      severity: "high",
    });
    riskScore += 15;
  }

  // ─── 4. フォームの送信先が外部ドメイン ───
  const forms = rawHtml.match(/<form[^>]*action=["']?(https?:\/\/[^"'\s>]+)["']?/gi) || [];
  for (const form of forms) {
    const actionMatch = form.match(/action=["']?(https?:\/\/[^"'\s>]+)["']?/i);
    if (actionMatch) {
      try {
        const actionHost = new URL(actionMatch[1]).hostname;
        if (actionHost !== domain && !actionHost.endsWith("." + domain)) {
          // 有名な決済サービスは除外
          const safeDomains = ["stripe.com", "paypal.com", "square.com", "pay.jp", "checkout.stripe.com", "google.com", "gmo-pg.com"];
          if (!safeDomains.some(s => actionHost === s || actionHost.endsWith("." + s))) {
            findings.push({
              type: "external_form",
              label: "外部ドメインへのフォーム送信",
              detail: `入力データが ${actionHost} に送信されます`,
              severity: "medium",
            });
            riskScore += 8;
          }
        }
      } catch { /* invalid URL */ }
    }
  }

  // ─── 5. 難読化JavaScript ───
  const scripts = rawHtml.match(/<script[\s\S]*?<\/script>/gi) || [];
  let obfuscationScore = 0;
  let hasEval = false;
  let hasBase64Bulk = false;
  let hasDocumentWrite = false;

  for (const script of scripts) {
    // eval() の使用
    if (/\beval\s*\(/.test(script)) { hasEval = true; obfuscationScore++; }
    // unescape + 長い文字列
    if (/unescape\s*\(/.test(script) && script.length > 500) obfuscationScore++;
    // 大量のbase64
    if (/[A-Za-z0-9+/]{100,}={0,2}/.test(script)) { hasBase64Bulk = true; obfuscationScore++; }
    // document.write での動的コンテンツ生成
    if (/document\.write\s*\(/.test(script)) { hasDocumentWrite = true; obfuscationScore++; }
    // String.fromCharCode の大量使用
    if ((script.match(/String\.fromCharCode/g) || []).length >= 3) obfuscationScore++;
    // \x エスケープの大量使用
    if ((script.match(/\\x[0-9a-fA-F]{2}/g) || []).length >= 20) obfuscationScore += 2;
  }

  if (obfuscationScore >= 3) {
    const details: string[] = [];
    if (hasEval) details.push("eval()");
    if (hasBase64Bulk) details.push("Base64エンコード");
    if (hasDocumentWrite) details.push("document.write");
    findings.push({
      type: "obfuscation",
      label: "難読化されたJavaScriptを検出",
      detail: `コードの意図を隠す手法（${details.join("・")}等）が使われています。悪意のあるスクリプトの可能性があります`,
      severity: "high",
    });
    riskScore += 10;
  } else if (obfuscationScore >= 1) {
    findings.push({
      type: "obfuscation",
      label: "やや不審なJavaScriptパターン",
      detail: "一部のスクリプトで難読化パターンが検出されました",
      severity: "low",
    });
    riskScore += 3;
  }

  // ─── 6. 不審な外部スクリプト読み込み ───
  const externalScripts = rawHtml.match(/<script[^>]*src=["']?(https?:\/\/[^"'\s>]+)["']?/gi) || [];
  const suspiciousScriptDomains: string[] = [];
  for (const tag of externalScripts) {
    const srcMatch = tag.match(/src=["']?(https?:\/\/[^"'\s>]+)["']?/i);
    if (srcMatch) {
      try {
        const scriptHost = new URL(srcMatch[1]).hostname;
        // 有名CDNは除外
        const safeCDNs = [
          "googleapis.com", "gstatic.com", "google.com", "googletagmanager.com",
          "google-analytics.com", "cloudflare.com", "cdnjs.cloudflare.com",
          "jsdelivr.net", "unpkg.com", "jquery.com", "bootstrapcdn.com",
          "facebook.net", "twitter.com", "line-scdn.net", "yahoo.co.jp",
          "rakuten.co.jp", "amazon.com", "cloudfront.net", "akamai.net",
          domain,
        ];
        if (!safeCDNs.some(s => scriptHost === s || scriptHost.endsWith("." + s))) {
          suspiciousScriptDomains.push(scriptHost);
        }
      } catch { /* invalid URL */ }
    }
  }
  const uniqueSuspicious = [...new Set(suspiciousScriptDomains)];
  if (uniqueSuspicious.length >= 5) {
    findings.push({
      type: "external_scripts",
      label: "多数の外部スクリプト読み込み",
      detail: `${uniqueSuspicious.length}個の外部ドメインからスクリプトが読み込まれています（${uniqueSuspicious.slice(0, 3).join(", ")}等）`,
      severity: "medium",
    });
    riskScore += 5;
  }

  // ─── 7. HTTPS → HTTP混在コンテンツ ───
  if (hasSSL) {
    const httpResources = (rawHtml.match(/(?:src|href|action)=["']http:\/\//gi) || []).length;
    if (httpResources >= 3) {
      findings.push({
        type: "mixed_content",
        label: "HTTP混在コンテンツ",
        detail: `HTTPS ページ内に ${httpResources} 件の HTTP リソースが含まれています。セキュリティが低下している可能性があります`,
        severity: "low",
      });
      riskScore += 3;
    }
  }

  // ─── 8. 隠しiframe ───
  const hiddenIframes = rawHtml.match(/<iframe[^>]*(?:style=["'][^"']*(?:display:\s*none|visibility:\s*hidden|width:\s*0|height:\s*0)[^"']*["']|width=["']?0["']?|height=["']?0["']?)[^>]*>/gi) || [];
  if (hiddenIframes.length > 0) {
    findings.push({
      type: "hidden_iframe",
      label: "隠しiframeを検出",
      detail: `非表示のiframeが${hiddenIframes.length}件検出されました。クリックジャッキングやマルウェア配布に使われる手法です`,
      severity: "high",
    });
    riskScore += 10;
  }

  return { findings, riskScore: Math.min(30, riskScore) };
}
