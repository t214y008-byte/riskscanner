"use client";
import { useState, useEffect, useCallback, useRef, use } from "react";
import type { AiResult, RdapData, ServerData, ScoringResult, ReviewEntry } from "@/lib/scoring";
import type { DomainInfo } from "@/lib/domain";
import type { SSLInfo } from "@/lib/ssl-check";
import type { SafeBrowsingResult } from "@/lib/safe-browsing";
import type { ThreatFinding } from "@/lib/threat-scan";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ScoreCard from "@/components/ScoreCard";
import OverviewTab from "@/components/result/OverviewTab";
import OperatorTab from "@/components/result/OperatorTab";
import DetailCheckTab from "@/components/result/DetailCheckTab";
import ReviewTab from "@/components/result/ReviewTab";
import SimilarTab from "@/components/result/SimilarTab";
import { AlertTriangle, Shield, Database, FileText, Server, Search, MessageSquare, Share2, RefreshCw, ExternalLink, Lock, ShieldAlert } from "lucide-react";
import Turnstile from "@/components/Turnstile";

interface ThreatScanResult {
  findings: ThreatFinding[];
  riskScore: number;
}

interface AnalysisData {
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  scoring: ScoringResult;
  reviews: ReviewEntry[];
  sslInfo?: SSLInfo | null;
  safeBrowsing?: SafeBrowsingResult | null;
  threatScan?: ThreatScanResult | null;
  domInfo: DomainInfo;
  cacheStatus: string;
  cachedAt: number;
  averageAxes?: { values: number[]; count: number } | null;
}

export default function CheckPage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain: rawDomain } = use(params);
  const domain = decodeURIComponent(rawDomain);
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("サービス評価");
  const [refreshing, setRefreshing] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>("");

  const turnstileTokenRef = useRef<string>("");

  const fetchAnalysis = useCallback(async (tokenOverride?: string) => {
    const tkn = typeof tokenOverride === "string" ? tokenOverride : turnstileTokenRef.current;
    setLoading(true);
    setError("");
    setProgress(0);

    // パーセンテージを段階的に進める（視覚的フィードバック）
    const ticks = [
      { pct: 15, ms: 800 },
      { pct: 30, ms: 2000 },
      { pct: 50, ms: 4000 },
      { pct: 70, ms: 7000 },
      { pct: 85, ms: 11000 },
      { pct: 92, ms: 16000 },
    ];
    const timers = ticks.map(t => setTimeout(() => setProgress(t.pct), t.ms));

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, turnstileToken: tkn }),
      });
      const json = await res.json();
      timers.forEach(clearTimeout);
      setProgress(100);
      if (!res.ok) {
        setError(json.error || "分析に失敗しました。");
        return;
      }
      setData(json);
    } catch {
      timers.forEach(clearTimeout);
      setError("ネットワークエラーが発生しました。インターネット接続を確認して再試行してください。");
    } finally {
      setLoading(false);
    }
  }, [domain]);

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
    turnstileTokenRef.current = token;
    fetchAnalysis(token);
  }, [fetchAnalysis]);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      fetchAnalysis();
    }
  }, [fetchAnalysis]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, turnstileToken: turnstileTokenRef.current }),
      });
      const json = await res.json();
      if (res.ok) setData(json);
    } catch { /* ignore */ }
    finally { setRefreshing(false); }
  }

  async function handleReview(entry: ReviewEntry) {
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain, ...entry }),
      });
      const json = await res.json();
      if (res.ok && data) {
        setData({ ...data, reviews: json.reviews, scoring: json.scoring || data.scoring });
      }
    } catch { /* ignore */ }
  }

  function copyShare() {
    navigator.clipboard?.writeText(`【サイトリスクチェック】\n${domain}\nhttps://riskscanner.jp/check/${domain}`);
    alert("クリップボードにコピーしました。");
  }

  // ローディング画面（パーセンテージ進捗）
  if (loading) {
    return (
      <div className="min-h-screen font-sans flex flex-col items-center justify-center px-4 bg-page">
        <div className="w-full max-w-xs text-center">
          <div className="w-12 h-12 rounded-full border-[3px] border-slate-200 border-t-blue-600 animate-spin mx-auto mb-5" />
          <p className="text-heading text-[15px] font-bold mb-1">{domain}</p>
          <p className="text-label text-[12px] font-semibold mb-5">安全性を診断しています…</p>

          {/* プログレスバー */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[13px] font-black text-blue-600">{progress}%</p>
        </div>
        {!turnstileToken && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
          <Turnstile onToken={handleTurnstileToken} />
        )}
      </div>
    );
  }

  // エラー画面
  if (error) {
    return (
      <div className="min-h-screen font-sans flex flex-col bg-page">
        <SiteHeader showSearch defaultDomain={domain} />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-5">
          <div className="bg-red-50 border border-red-200 rounded-lg px-6 py-5 text-center max-w-md">
            <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-red-600 mb-2">{error}</p>
            <button onClick={() => fetchAnalysis()}
              className="bg-blue-600 hover:bg-blue-700 border-none text-white rounded-md px-5 py-2 text-xs font-bold cursor-pointer">
              再試行
            </button>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!data) return null;

  const { aiResult, rdap, server, scoring, reviews, sslInfo, safeBrowsing, threatScan, domInfo, cacheStatus, cachedAt, averageAxes } = data;
  const { hardRule, signals } = scoring;
  const voiceCount = reviews.length + (aiResult.web_voices?.length || 0);
  const kuchiTab = voiceCount > 0 ? `口コミ（${voiceCount}）` : "口コミ";
  const TABS = ["サービス評価", kuchiTab, "運営情報", "詳細チェック", "類似サービス"];

  // 「口コミ」で遷移されたら実タブ名に変換
  function switchTab(t: string) {
    if (t === "口コミ" || t.startsWith("口コミ")) setTab(kuchiTab);
    else setTab(t);
  }

  const highlights = aiResult.highlights || [];
  const webVoices = aiResult.web_voices || [];
  const total = reviews.length;
  const safeC = reviews.filter(v => v.verdict === "safe").length;
  const riskC = total - safeC;

  return (
    <div className="min-h-screen font-sans flex flex-col bg-page">
      <SiteHeader showSearch defaultDomain={domain} />
      <main className="flex-1 flex flex-col">

      {/* パンくずリスト */}
      <nav aria-label="パンくずリスト" className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-3 pb-1">
        <ol className="flex items-center gap-1.5 text-[11px] text-muted list-none m-0 p-0">
          <li><a href="/" className="hover:text-blue-600 no-underline text-muted transition-colors">トップ</a></li>
          <li aria-hidden="true">/</li>
          <li className="text-heading font-bold truncate max-w-[200px]" aria-current="page">{domain}</li>
        </ol>
      </nav>

      {/* バナー */}
      {domInfo.isPunycode && (
        <div className="bg-red-50 border-b border-red-200 py-2">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-xs text-red-600 font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              {domInfo.punycodeWarning} — <span className="font-mono">{domain}</span>
            </p>
          </div>
        </div>
      )}
      {hardRule === "kokusen" && (
        <div className="bg-violet-50 border-b border-violet-200 py-2">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-xs text-violet-600 font-bold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              国民生活センター 注意喚起対象 — {signals[0]?.label}
            </p>
          </div>
        </div>
      )}
      {hardRule === "safebrowsing" && (
        <div className="bg-red-50 border-b border-red-200 py-2">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-xs text-red-600 font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Google Safe Browsing: 危険なサイトとして報告済み — {safeBrowsing?.threats?.join("・")}
            </p>
          </div>
        </div>
      )}

      {/* URL バー */}
      <div className="bg-white border-b-2 border-slate-300 py-2">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-2 items-center">
          <span className="text-[12px] font-bold text-muted flex-1 overflow-hidden text-ellipsis whitespace-nowrap">riskscanner.jp/check/{domain}</span>
          {cacheStatus === "new" && <span className="text-[12px] font-black text-white bg-blue-600 rounded px-2 py-0.5 flex-shrink-0">新規分析</span>}
          {cacheStatus === "fresh" && <span className="text-[12px] font-black text-white bg-emerald-600 rounded px-2 py-0.5 flex-shrink-0">キャッシュ済</span>}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex-1 w-full">
        {/* ── PC: 2カラム / SP: 1カラム ── */}
        <div className="lg:flex lg:gap-6">
          {/* ── メインカラム ── */}
          <div className="flex-1 min-w-0">
            <ScoreCard
              domain={domain} aiResult={aiResult} rdap={rdap} server={server} scoring={scoring}
              reviews={reviews} onTabChange={switchTab} activeTab={tab} tabs={TABS}
              sslType={sslInfo?.type} averageAxes={averageAxes}
            />

            {/* タブコンテンツ */}
            <div className="mt-4">
              {tab === "サービス評価" && <OverviewTab aiResult={aiResult} rdap={rdap} server={server} scoring={scoring} reviews={reviews} onTabChange={switchTab} />}
              {tab.startsWith("口コミ") && <ReviewTab domain={domain} reviews={reviews} onReview={handleReview} webVoices={aiResult.web_voices} />}
              {tab === "運営情報" && <OperatorTab aiResult={aiResult} rdap={rdap} server={server} sslInfo={sslInfo} />}
              {tab === "詳細チェック" && <DetailCheckTab aiResult={aiResult} rdap={rdap} server={server} scoring={scoring} threatFindings={threatScan?.findings} onTabChange={switchTab} />}
              {tab === "類似サービス" && <SimilarTab siteCategory={aiResult.site_category} alternatives={aiResult.alternatives} />}
            </div>

            {/* 口コミ訴求バナー */}
            {!tab.startsWith("口コミ") && (
              <div className="mt-5 bg-blue-50 border-2 border-blue-200 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <MessageSquare className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <p className="text-[13px] font-black text-blue-800">このサイトを使ったことはありますか？</p>
                    <p className="text-[12px] text-blue-600 mt-0.5">あなたの体験が、他のユーザーの安全に役立ちます</p>
                  </div>
                </div>
                <button onClick={() => setTab(kuchiTab)}
                  className="bg-blue-600 border-none text-white rounded-lg px-5 py-2 text-[12px] font-black cursor-pointer hover:bg-blue-700 whitespace-nowrap flex-shrink-0">
                  口コミを投稿する
                </button>
              </div>
            )}

            {/* サイドバー内容（モバイルのみ：タブコンテンツの下に表示） */}
            <div className="lg:hidden mt-5 space-y-3">
              <SidebarContent
                webVoices={webVoices}
                total={total} safeC={safeC} riskC={riskC}
                aiResult={aiResult} cacheStatus={cacheStatus} cachedAt={cachedAt}
                refreshing={refreshing} onRefresh={handleRefresh}
                onTabChange={switchTab} copyShare={copyShare}
              />
            </div>

            <p className="text-[12px] text-muted text-center mt-6 leading-relaxed">
              本分析はAIによる参考情報です。安全性を保証するものではありません。最終判断はご自身でお願いします。
            </p>

            {/* SEOコンテンツ */}
            <div className="mt-10 border-t border-slate-300 pt-7">
              <h2 className="text-sm sm:text-base font-bold text-heading mb-1.5">{domain} の安全性チェック結果</h2>
              <p className="text-xs text-body leading-loose mb-7">
                このページでは <strong>{domain}</strong> の安全性を、ドメイン登録情報・SSL証明書・サーバー情報・特定商取引法の記載・HTML脅威スキャン・Web上の評判・ユーザーのレビューなど8つの観点から総合的に判定しています。
                安全性はA〜Eの5段階グレードで判定されます。
              </p>
              <h3 className="text-[13px] font-bold text-heading pb-1.5 mb-3.5 border-b border-slate-300">このツールのチェック項目</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-7 list-none m-0 p-0">
                {[
                  { icon: Database, title: "ドメイン登録情報（RDAP）", body: "ドメインがいつ取得されたかを公式のRDAPデータベースから取得します。取得から間もないドメインは詐欺サイトである可能性が高いため、リスク評価に影響します。" },
                  { icon: Lock, title: "SSL証明書の検証", body: "サイトのSSL証明書をTLS接続で実際に検証し、種別（EV/OV/DV）・発行者・有効期限を確認します。証明書が無効な場合や期限切れ間近の場合はリスク評価に反映されます。" },
                  { icon: FileText, title: "特定商取引法の記載", body: "日本の法律では、ECサイトや有料サービスには特定商取引法に基づく表示が義務付けられています。記載がない場合は法的義務違反の可能性があります。" },
                  { icon: Server, title: "サーバー位置情報", body: "サイトが置かれているサーバーの国・地域・運営組織をIPアドレスから特定します。日本向けサービスなのにサーバーが海外にある場合の参考情報として表示します。" },
                  { icon: ShieldAlert, title: "HTML脅威スキャン", body: "サイトのHTMLを解析し、不審なリダイレクト・隠しiframe・難読化されたJavaScript・外部ドメインへのフォーム送信・HTTP上でのパスワード入力など、技術的な脅威パターンを検出します。" },
                  { icon: Shield, title: "国民生活センターDB", body: "消費者庁・国民生活センターが公表している悪質サイト情報と照合します。登録済みのサイトは自動的に高リスクと判定されます。" },
                  { icon: Search, title: "Web上の評判・口コミ", body: "Web検索を通じてそのサイトに関する被害報告・口コミ・ニュースを調査します。悪評が多いサイトほど安全性グレードに反映されます。" },
                  { icon: MessageSquare, title: "ユーザーレビュー", body: "実際にこのサービスを利用したユーザーからの報告です。フィッシング・偽ショッピング・ブランド偽装などのタグとコメントを確認できます。5件以上集まると安全性グレードに参考反映されます。" },
                ].map((item, i) => (
                  <li key={i} className="card p-3 sm:p-3.5 flex gap-3 items-start">
                    <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <item.icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-label mb-0.5">{item.title}</p>
                      <p className="text-[12px] text-body leading-relaxed">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <h3 className="text-[13px] font-bold text-heading pb-1.5 mb-3 border-b border-slate-300">安全性グレードの見方</h3>
              <ul className="flex flex-wrap gap-2 mb-7 list-none m-0 p-0">
                {[
                  { grade: "A", label: "問題なし", color: "#16a34a", desc: "長期運営・特商法あり・信頼できる実績が確認されました" },
                  { grade: "B", label: "概ね安全", color: "#15803d", desc: "目立った問題は検出されていませんが、利用前に運営情報の確認を推奨します" },
                  { grade: "C", label: "注意が必要", color: "#d97706", desc: "複数の注意点が検出されています。特商法の記載や運営情報をよく確認してください" },
                  { grade: "D", label: "リスクあり", color: "#dc2626", desc: "フィッシングや偽装サイトの可能性があります。個人情報の入力は控えてください" },
                  { grade: "E", label: "高リスク", color: "#dc2626", desc: "詐欺・偽装サイトの強い疑いがあります。アクセスおよび取引は推奨しません" },
                ].map((s, i) => (
                  <li key={i} className="card p-2.5 sm:p-3 flex-1 min-w-[160px]">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[14px] font-black" style={{ color: s.color }}>{s.grade}</span>
                      <span className="text-[12px] font-semibold rounded px-1.5 py-0.5" style={{ color: s.color, background: `${s.color}18`, border: `1px solid ${s.color}30` }}>{s.label}</span>
                    </div>
                    <p className="text-[12px] text-body leading-relaxed">{s.desc}</p>
                  </li>
                ))}
              </ul>
              <h3 className="text-[13px] font-bold text-heading pb-1.5 mb-2.5 border-b border-slate-300">ご注意事項</h3>
              <p className="text-[12px] text-muted leading-loose">
                本サービスの安全性グレードはAI・Web検索・公開データベースを組み合わせた参考情報であり、安全性を保証するものではありません。
                特に「AI推測」とラベルされた項目は不正確な場合があります。
                重要な取引や個人情報の入力を行う前に、特定商取引法の記載・運営会社の実在確認・複数の情報源での確認を行うことを強く推奨します。
                被害に遭った場合は消費者ホットライン（局番なし <strong>188</strong>）または警察相談専用電話（<strong>#9110</strong>）にご連絡ください。
              </p>
            </div>
          </div>

          {/* ── サイドバー（PCのみ） ── */}
          <aside className="hidden lg:block w-[280px] flex-shrink-0">
            <div className="sticky top-16 space-y-4">
              <SidebarContent
                webVoices={webVoices}
                total={total} safeC={safeC} riskC={riskC}
                aiResult={aiResult} cacheStatus={cacheStatus} cachedAt={cachedAt}
                refreshing={refreshing} onRefresh={handleRefresh}
                onTabChange={switchTab} copyShare={copyShare}
              />
            </div>
          </aside>
        </div>
      </div>

      </main>
      <SiteFooter />

      {/* 構造化データ */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "トップ", item: "https://riskscanner.jp" },
                { "@type": "ListItem", position: 2, name: `${domain} の安全性チェック`, item: `https://riskscanner.jp/check/${domain}` },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "WebPage",
              name: `${domain} の安全性チェック`,
              url: `https://riskscanner.jp/check/${domain}`,
              description: `${domain} の安全性を8つの観点から総合的に診断した結果です。`,
              isPartOf: { "@type": "WebSite", name: "RISK SCANNER", url: "https://riskscanner.jp" },
              ...(data && data.reviews.length > 0 ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: (data.reviews.filter(r => r.rating && r.rating > 0).reduce((s, r) => s + (r.rating || 0), 0) / Math.max(1, data.reviews.filter(r => r.rating && r.rating > 0).length)).toFixed(1),
                  bestRating: "5",
                  worstRating: "1",
                  ratingCount: data.reviews.filter(r => r.rating && r.rating > 0).length,
                  reviewCount: data.reviews.length,
                },
              } : {}),
            },
          ]),
        }}
      />
    </div>
  );
}

/* ── サイドバー内容（PC/SP共通） ── */
interface SidebarProps {
  webVoices: { text: string; source: string }[];
  total: number;
  safeC: number;
  riskC: number;
  aiResult: AiResult;
  cacheStatus: string;
  cachedAt: number;
  refreshing: boolean;
  onRefresh: () => void;
  onTabChange: (tab: string) => void;
  copyShare: () => void;
}

function SidebarContent({
  webVoices, total, safeC, riskC,
  aiResult, cacheStatus, cachedAt, refreshing, onRefresh,
  onTabChange, copyShare,
}: SidebarProps) {
  return (
    <>
      {/* みんなの口コミ */}
      <div className="bg-white border-2 border-slate-300 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[12px] font-black text-label m-0">みんなの口コミ</h2>
          <div className="flex items-center gap-1.5">
            {total === 0 && (!webVoices.length) ? (
              <span className="text-[12px] font-bold text-muted">まだ投稿なし</span>
            ) : total === 0 && webVoices.length > 0 ? (
              <span className="text-[12px] font-bold text-label bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5">ネット {webVoices.length}件</span>
            ) : (
              <>
                {safeC > 0 && <span className="text-[12px] font-black text-green-600 bg-green-50 border border-green-200 rounded px-1.5 py-0.5">安全 {safeC}</span>}
                {riskC > 0 && <span className="text-[12px] font-black text-red-600 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">危険 {riskC}</span>}
              </>
            )}
          </div>
        </div>
        {/* 件数内訳の補足 */}
        {total === 0 && webVoices.length > 0 && (
          <p className="text-[12px] text-muted mb-2">Web検索から自動収集した声です</p>
        )}
        {total > 0 && webVoices.length > 0 && (
          <p className="text-[12px] text-muted mb-2">レビュー{total}件 + ネットの声{webVoices.length}件</p>
        )}
        {webVoices.length > 0 && (
          <div className="space-y-2 mb-3">
            {webVoices.slice(0, 2).map((v, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <span className="text-muted text-xs leading-none mt-0.5">&ldquo;</span>
                <p className="text-[11.5px] text-body leading-relaxed flex-1">
                  {v.text}
                  <span className="text-[12px] text-muted ml-1">参考：{v.source}</span>
                </p>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => onTabChange("口コミ")}
          className="w-full bg-blue-600 border-none text-white rounded-lg px-3 py-2 text-[12px] font-black cursor-pointer hover:bg-blue-700">
          口コミを書く
        </button>
      </div>

      {/* アクション */}
      <div className="bg-white border-2 border-slate-300 rounded-xl p-3 flex gap-2">
        <button onClick={() => onTabChange("口コミ")}
          className="flex-1 bg-red-50 border border-red-200 text-red-600 rounded-lg px-2 py-2 text-[12px] font-black cursor-pointer flex items-center justify-center gap-1.5 hover:bg-red-100">
          <AlertTriangle className="w-3.5 h-3.5" /> 被害を報告
        </button>
        <button onClick={copyShare}
          className="flex-1 bg-slate-50 border border-slate-300 text-body rounded-lg px-2 py-2 text-[12px] font-bold cursor-pointer flex items-center justify-center gap-1.5 hover:bg-slate-100">
          <Share2 className="w-3.5 h-3.5" /> シェア
        </button>
      </div>

      {/* 安心して使える類似サービス */}
      {aiResult.alternatives && aiResult.alternatives.length > 0 && (
        <div className="bg-white border-2 border-slate-300 rounded-xl p-4">
          <h2 className="text-[12px] font-black text-label mb-3 m-0">代わりに使えるサービス</h2>
          <div className="space-y-0">
            {aiResult.alternatives.slice(0, 3).map((alt, i) => (
              <a key={i} href={alt.url} target="_blank"
                rel={alt.af ? "sponsored noopener" : "noopener noreferrer"}
                className="group flex items-center gap-2 py-2 no-underline border-b border-slate-200 last:border-b-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-heading group-hover:text-blue-600 transition-colors truncate">{alt.name}</p>
                  <p className="text-[10.5px] text-body truncate">{alt.desc}</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-500 flex-shrink-0 transition-colors" />
              </a>
            ))}
          </div>
          <button onClick={() => onTabChange("類似サービス")}
            className="mt-2.5 w-full bg-slate-50 border border-slate-300 text-body rounded-lg px-3 py-1.5 text-[12px] font-bold cursor-pointer hover:bg-slate-100 text-center">
            すべて見る
          </button>
        </div>
      )}

      {/* チェック日時 */}
      <div className="bg-white border-2 border-slate-300 rounded-xl px-4 py-3 flex items-center justify-between">
        <span className="text-[12px] text-muted">
          {cachedAt ? new Date(cachedAt).toLocaleString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}
        </span>
        {cacheStatus === "stale" && (
          <button onClick={onRefresh} disabled={refreshing}
            className="bg-transparent border border-slate-300 text-label rounded-md px-2 py-1 text-[12px] font-bold cursor-pointer hover:bg-slate-50 flex items-center gap-1">
            <RefreshCw className="w-3 h-3" />
            {refreshing ? "更新中…" : "再チェック"}
          </button>
        )}
      </div>
    </>
  );
}
