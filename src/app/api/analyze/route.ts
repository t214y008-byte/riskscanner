import { NextRequest, NextResponse } from "next/server";
import { parseDomain, kokusenCheck } from "@/lib/domain";
import { calcScore } from "@/lib/scoring";
import type { AiResult, RdapData, ServerData } from "@/lib/scoring";
import { fetchRdap } from "@/lib/rdap";
import { fetchServerInfo } from "@/lib/server-info";
import { analyzeWithAI } from "@/lib/ai-analyze";
import { fetchSiteContent } from "@/lib/site-fetch";
import { checkSSL } from "@/lib/ssl-check";
import { checkSafeBrowsing } from "@/lib/safe-browsing";
import { scanThreats } from "@/lib/threat-scan";
import { getCached, setCached, isCacheStale, getReviews, checkRateLimit, incrementRateLimit, getAverageAxes } from "@/lib/store";
import { DAILY_LIMIT } from "@/lib/constants";
import { verifyTurnstile } from "@/lib/turnstile";
import { checkOrigin, getClientIP } from "@/lib/api-security";
import { apiError } from "@/lib/api-error";

const DEMO_MODE = !process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === "sk-ant-REPLACE_ME";

function getDemoData(domain: string) {
  const now = Date.now();
  const aiResult: AiResult = {
    domain,
    site_name: domain.replace(/\..+$/, "").charAt(0).toUpperCase() + domain.replace(/\..+$/, "").slice(1),
    verdict: "いくつかの注意点があるものの、現時点で重大なリスクは検出されていません。利用前に運営情報を確認することを推奨します。",
    summary: `${domain} について、ドメイン登録情報・特定商取引法の記載・Web上の評判を調査しました。運営歴は比較的短いものの、基本的な法定表記は確認されています。`,
    is_listed: false,
    tokushoho: "present",
    ssl: "dv",
    brand_impersonation: false,
    japan_scam_pattern: null,
    scam_signals: [],
    reputation: "neutral",
    ai_adjust: 5,
    operator: {
      company_name: "株式会社デモ",
      company_source: "web",
      address: "東京都渋谷区神宮前1-2-3",
      address_source: "site",
      is_listed_exchange: null,
      founded: "2020年",
      tokushoho_url: `https://${domain}/tokusho`,
    },
    checks: [
      { label: "法的表記の確認", result: "サイト内フッターに「特定商取引法に基づく表記」へのリンクを確認。事業者名・所在地・連絡先の記載があり、法的要件を満たしていると判断する。", risk: "low", source: "site" },
      { label: "運営実態の調査", result: "RDAP情報より2022年4月にドメイン取得を確認。約3年の運営実績があり、短期間で閉鎖する詐欺サイトの特徴には該当しない。お名前.comで管理されている。", risk: "low", source: "rdap" },
      { label: "技術的な安全性", result: "DV（ドメイン認証）SSL証明書が有効に設定されている。サーバーは日本国内（AWS東京リージョン）に設置されており、国内向けサービスとして妥当な構成と判断する。", risk: "low", source: "web" },
      { label: "外部評判の調査", result: "Web検索の結果、みん評にて「対応が遅い」等のネガティブな投稿を複数確認。ただし詐欺報告や消費者センターへの相談事例は見つからなかった。継続的な注意を推奨する。", risk: "medium", source: "web" },
      { label: "コンテンツの安全性", result: "サイト内容を分析した結果、一般的なECサイトの構成であり、ブランド偽装や不正な価格設定は検出されなかった。商品画像・説明文に不審な点は見受けられない。", risk: "low", source: "ai" },
    ],
    keywords: [`${domain} 評判`, `${domain} 口コミ`, `${domain} 安全`],
    warnings: [
      "一部のレビューサイトでネガティブな評価が見られます",
      "返品・返金ポリシーの詳細が確認しづらい状態です",
    ],
    highlights: [
      "中規模の総合通販サイト、日用品から家電まで幅広く取り扱い",
      "会員登録で割引クーポンが配布されるポイント還元型の仕組み",
      "配送はヤマト運輸と提携、注文から2〜4日で届く",
    ],
    tips: [
      "購入前に運営会社の住所をGoogleマップで確認してみましょう",
      "支払い方法がクレジットカードに対応しているか確認しましょう",
      "高額商品の場合は他のショップと価格を比較しましょう",
    ],
    web_voices: [
      { text: "注文から2日で届いた。梱包も丁寧で満足", source: "価格.com", source_url: "https://review.kakaku.com/example" },
      { text: "安いけど品質はまあまあ。値段相応かな", source: "みん評", source_url: "https://minhyo.jp/example" },
      { text: "問い合わせ対応が遅い。3日待った", source: "X", source_url: "https://x.com/example/status/123" },
      { text: "ポイント還元率が高くてリピートしてる", source: "知恵袋", source_url: "https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/example" },
    ],
    site_category: "ECサイト（総合通販）",
    alternatives: [
      { name: "Amazon.co.jp", url: "https://www.amazon.co.jp", desc: "国内最大級の総合通販サイト", reason: "東証上場・返品保証あり", af: true },
      { name: "楽天市場", url: "https://www.rakuten.co.jp", desc: "ポイント還元が充実の通販モール", reason: "東証プライム上場企業", af: true },
      { name: "Yahoo!ショッピング", url: "https://shopping.yahoo.co.jp", desc: "PayPay連携でお得に買い物", reason: "LINEヤフー運営・上場企業", af: true },
    ],
  };

  const rdap: RdapData = {
    registered: "2022-04-15",
    registrar: "お名前.com",
    tld: domain.split(".").pop() || "com",
    ageDays: 1055,
    ageYears: "2",
    status: ["active"],
  };

  const server: ServerData = {
    country: "日本",
    countryCode: "JP",
    region: "関東",
    city: "東京",
    isp: "Amazon Web Services",
    org: "AWS Tokyo",
    as: "AS16509 Amazon.com Inc.",
  };

  const reviews = [
    { verdict: "safe", reasons: ["実際に購入した"], comment: "商品は無事届きました。梱包も丁寧で、注文から3日で届きました。", ts: now - 1800000, rating: 4, nickname: "買い物好き", relationship: "購入者" },
    { verdict: "danger", reasons: ["フィッシング", "SMS誘導"], comment: "購入後に不審なSMSが届くようになりました。個人情報の取り扱いに不安があります。", ts: now - 5400000, rating: 1, nickname: "セキュリティ重視", relationship: "購入者" },
    { verdict: "safe", reasons: ["長年利用している"], comment: "3年ほど利用していますが、特にトラブルはありません。", ts: now - 14400000, rating: 5, nickname: "リピーター", relationship: "購入者" },
    { verdict: "safe", reasons: ["公式サイトと確認済み"], comment: "公式SNSアカウントからもリンクされており、正規サイトだと確認できました。", ts: now - 43200000, rating: 4, nickname: "", relationship: "閲覧のみ" },
    { verdict: "danger", reasons: ["偽ショッピング"], comment: "商品が届かず、問い合わせ先にも連絡がつかない状態です。", ts: now - 86400000, rating: 1, nickname: "被害者A", relationship: "購入者" },
    { verdict: "safe", reasons: ["実際に購入した"], comment: "", ts: now - 172800000, rating: 3, nickname: "", relationship: "購入者" },
    { verdict: "danger", reasons: ["ブランド偽装"], comment: "届いた商品が明らかに偽物でした。写真と全然違います。", ts: now - 259200000, rating: 1, nickname: "要注意", relationship: "購入者" },
  ];

  const sslInfo = {
    valid: true,
    issuer: "Let's Encrypt",
    subject: domain,
    type: "dv" as const,
    expires: new Date(now + 75 * 24 * 60 * 60 * 1000).toISOString(),
    daysUntilExpiry: 75,
    protocol: "TLSv1.3",
  };

  const safeBrowsing = { safe: true, threats: [] as string[] };
  const threatScan = { findings: [] as { type: string; label: string; detail: string; severity: string }[], riskScore: 0 };

  return { aiResult, rdap, server, reviews, sslInfo, safeBrowsing, threatScan, now };
}

export async function POST(req: NextRequest) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();
    const rawDomain = body.domain;
    if (!rawDomain || typeof rawDomain !== "string") {
      return apiError("INVALID_INPUT", "ドメインを指定してください", 400);
    }

    const domInfo = parseDomain(rawDomain);
    if (!domInfo.domain) {
      return apiError("INVALID_INPUT", "有効なドメインを入力してください", 400);
    }

    const domain = domInfo.domain;

    // 自サイトは診断対象外
    if (domain === "riskscanner.jp" || domain.endsWith(".riskscanner.jp")) {
      return apiError("BLOCKED_DOMAIN", "このサイトは診断対象外です。", 400);
    }

    // Turnstile ボット検証（デモモード時・シークレットキー未設定時はスキップ）
    if (!DEMO_MODE && process.env.TURNSTILE_SECRET_KEY) {
      const turnstileToken = body.turnstileToken;
      if (!turnstileToken || typeof turnstileToken !== "string") {
        return apiError("TURNSTILE_REQUIRED", "セキュリティ検証が必要です。ページを再読み込みしてください。", 403);
      }
      const valid = await verifyTurnstile(turnstileToken);
      if (!valid) {
        return apiError("TURNSTILE_FAILED", "セキュリティ検証に失敗しました。ページを再読み込みしてください。", 403);
      }
    }

    // デモモード: APIキー未設定時はダミーデータを返す
    if (DEMO_MODE) {
      const demo = getDemoData(domain);
      const kokusen = kokusenCheck(domain);
      const scoring = calcScore(demo.aiResult, demo.rdap, kokusen, demo.server, demo.reviews, domInfo.isPunycode, demo.sslInfo, demo.safeBrowsing);
      const averageAxes = await getAverageAxes();
      return NextResponse.json({
        aiResult: demo.aiResult,
        rdap: demo.rdap,
        server: demo.server,
        scoring,
        reviews: demo.reviews,
        sslInfo: demo.sslInfo,
        safeBrowsing: demo.safeBrowsing,
        threatScan: demo.threatScan,
        domInfo,
        cacheStatus: "demo",
        cachedAt: demo.now,
        averageAxes,
      });
    }

    const ip = getClientIP(req);
    const reviews = await getReviews(domain);

    // キャッシュチェック
    const cached = await getCached(domain);
    if (cached && !isCacheStale(cached)) {
      // スコアをレビューで再計算
      const kokusen = kokusenCheck(domain);
      const scoring = calcScore(cached.payload.aiResult, cached.payload.rdap, kokusen, cached.payload.server, reviews, domInfo.isPunycode);
      const averageAxes = await getAverageAxes();
      return NextResponse.json({
        ...cached.payload,
        scoring,
        reviews,
        domInfo,
        cacheStatus: "fresh",
        cachedAt: cached.cachedAt,
        averageAxes,
      });
    }

    // レート制限（キャッシュミスの場合のみ）
    if (!cached && await checkRateLimit(ip, DAILY_LIMIT)) {
      return apiError("RATE_LIMITED", "本日の無料スキャン上限（3回）に達しました。明日またご利用ください。", 429);
    }

    // 国民生活センターチェック
    const kokusen = kokusenCheck(domain);
    if (kokusen.hit) {
      const ai: AiResult = {
        domain,
        verdict: "国民生活センター注意喚起対象",
        summary: kokusen.msg!,
        is_listed: false,
        tokushoho: "unknown",
        ssl: "unknown",
        brand_impersonation: false,
        japan_scam_pattern: null,
        scam_signals: [],
        reputation: "negative",
        ai_adjust: 0,
        operator: {},
        checks: [],
        keywords: [`${domain} 詐欺`, `${domain} 危険`],
        warnings: [kokusen.msg!],
        highlights: ["国民生活センターが注意喚起している危険なサイト", "消費者被害の報告が確認されている", "利用・取引は強く非推奨"],
        web_voices: [],
        tips: ["このサイトの利用はお控えください", "消費者ホットライン（188）に相談できます"],
      };
      const scoring = calcScore(ai, null, kokusen, null, reviews, domInfo.isPunycode);
      const payload = { aiResult: ai, rdap: null, server: null, scoring };
      const now = Date.now();
      await setCached(domain, { payload, cachedAt: now });
      if (!cached) await incrementRateLimit(ip);
      const averageAxes = await getAverageAxes();

      return NextResponse.json({ ...payload, reviews, domInfo, cacheStatus: "new", cachedAt: now, averageAxes });
    }

    // 並列実行: RDAP + サーバー情報 + サイトHTML取得 + SSL + Safe Browsing
    const [rdap, server, siteContent, sslInfo, safeBrowsing] = await Promise.all([
      fetchRdap(domain),
      fetchServerInfo(domain),
      fetchSiteContent(domain),
      checkSSL(domain),
      checkSafeBrowsing(domain),
    ]);

    // サイト内容をAIに渡して分析
    const aiResult = await analyzeWithAI(domain, siteContent.html);

    // HTML脅威スキャン（トークン消費ゼロ）
    const threatScan = scanThreats(siteContent.rawHtml, domain, siteContent.redirectUrl, siteContent.hasSSL);

    const scoring = calcScore(aiResult, rdap, kokusenCheck(domain), server, reviews, domInfo.isPunycode, sslInfo, safeBrowsing, threatScan.riskScore);
    const payload = { aiResult, rdap, server, scoring, sslInfo, safeBrowsing, threatScan };
    const now = Date.now();
    await setCached(domain, { payload, cachedAt: now });
    if (!cached) await incrementRateLimit(ip);
    const averageAxes = await getAverageAxes();

    return NextResponse.json({ ...payload, reviews, domInfo, cacheStatus: cached ? "stale" : "new", cachedAt: now, averageAxes });
  } catch (e) {
    console.error("Analysis error:", e);
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("ENOTFOUND") || msg.includes("getaddrinfo")) {
      return apiError("DOMAIN_NOT_FOUND", "サイトが見つかりません。URLが正しいか確認してください。", 422);
    }
    if (msg.includes("ECONNREFUSED") || msg.includes("ETIMEDOUT") || msg.includes("ECONNRESET")) {
      return apiError("CONNECTION_FAILED", "サイトに接続できませんでした。サーバーが停止しているか、アクセスが制限されている可能性があります。", 422);
    }
    if (msg.includes("anthropic") || msg.includes("API") || msg.includes("rate_limit")) {
      return apiError("AI_UNAVAILABLE", "AI分析サービスが一時的に利用できません。しばらくしてから再試行してください。", 503);
    }
    return apiError("INTERNAL_ERROR", "分析に失敗しました。URLを確認して再試行してください。", 500);
  }
}
