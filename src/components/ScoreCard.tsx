"use client";
import { useState } from "react";
import { riskGrade, isFraudulent } from "@/lib/constants";
import type { AiResult, RdapData, ServerData, ScoringResult, ReviewEntry } from "@/lib/scoring";
import { RadarSVGCompact, calcAxes, barColor, scoreLabel } from "@/components/result/RadarChart";
import { HelpCircle, X } from "lucide-react";
import InfoTip from "@/components/ui/InfoTip";

interface ScoreCardProps {
  domain: string;
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  scoring: ScoringResult;
  reviews: ReviewEntry[];
  onTabChange: (tab: string) => void;
  activeTab: string;
  tabs: string[];
  sslType?: string;
  averageAxes?: { values: number[]; count: number } | null;
}

export default function ScoreCard({
  domain, aiResult, rdap, server, scoring, reviews,
  onTabChange, activeTab, tabs, sslType, averageAxes,
}: ScoreCardProps) {
  const { finalScore } = scoring;
  const fraud = isFraudulent(aiResult, scoring.hardRule);
  const g = riskGrade(finalScore, fraud);
  const axes = calcAxes(aiResult, rdap, server, scoring, reviews, sslType);
  const siteName = aiResult.site_name || null;
  const companyName = aiResult.operator?.company_name || null;
  const highlights = aiResult.highlights || [];
  const webVoices = aiResult.web_voices || [];
  const isOverview = activeTab === "サービス評価";

  return (
    <div className="bg-white border-2 border-slate-300 rounded-xl overflow-hidden">
      {/* ── ヘッダー（常時表示） ── */}
      <div className="px-5 sm:px-6 pt-5 pb-1">
        <div className="flex items-start gap-2.5 mb-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
            alt="" width={28} height={28}
            className="rounded-md flex-shrink-0 bg-slate-100 mt-0.5"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-black text-heading tracking-tight truncate leading-tight">
              {siteName || domain}
            </h1>
            {companyName && (
              <p className="text-[12.5px] font-bold text-label truncate">{companyName}</p>
            )}
            {siteName && <p className="text-[11px] text-muted truncate">{domain}</p>}
          </div>
        </div>
        {/* verdict + summary */}
        <p className="text-[13.5px] font-black text-heading leading-relaxed mt-2.5 mb-1">{aiResult.verdict}</p>
        <p className="text-[12.5px] text-body leading-relaxed mb-3">{aiResult.summary}</p>

        {/* 安全性チェック（常時表示） */}
        <div className="border-t border-slate-200 pt-3 pb-2">
          <h2 className="text-[11px] font-black text-label mb-2.5 m-0">安全性チェック</h2>
          <div className="flex items-center gap-3.5">
            <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-lg flex items-center justify-center" style={{ background: g.bg, border: `1.5px solid ${g.border}` }}>
              <span className="text-2xl sm:text-3xl font-black leading-none tracking-tight" style={{ color: g.color }}>{g.grade}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] sm:text-[14px] font-black leading-tight" style={{ color: g.color }}>{g.label}</p>
              <p className="text-[11.5px] text-body leading-relaxed mt-0.5">{g.desc}</p>
              <button
                onClick={() => onTabChange("詳細チェック")}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-transparent border-none cursor-pointer p-0 mt-1 transition-colors"
              >
                詳細を見る →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── タブ ── */}
      <div style={{ borderBottom: "2px solid #1a6faf" }}>
        <div role="tablist" className="flex px-2 sm:px-0 gap-1 sm:gap-0 overflow-x-auto overflow-y-hidden tab-scroll">
          {tabs.map(t => {
            const isActive = activeTab === t;
            return (
              <button key={t} role="tab" aria-selected={isActive} onClick={() => onTabChange(t)}
                className={`py-2.5 px-3 sm:px-4 flex-1 text-[12.5px] sm:text-[13px] cursor-pointer rounded-t transition-colors leading-tight text-center whitespace-nowrap ${
                  isActive
                    ? "font-black -mb-[2px] z-10"
                    : "font-bold"
                }`}
                style={isActive
                  ? { background: "#fff", color: "#1a6faf", border: "2px solid #1a6faf", borderBottom: "2px solid #fff" }
                  : { background: "#edf2f6", color: "#5a6b7d", border: "none" }
                }
                onMouseEnter={e => { if (!isActive) (e.target as HTMLElement).style.background = "#dce8f3"; }}
                onMouseLeave={e => { if (!isActive) (e.target as HTMLElement).style.background = "#edf2f6"; }}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 概要タブのみ: レーダー + スコア + 特徴 + 口コミ ── */}
      {isOverview && (
        <OverviewSection
          axes={axes} highlights={highlights} webVoices={webVoices}
          onTabChange={onTabChange} averageAxes={averageAxes}
        />
      )}
    </div>
  );
}

/* ── 概要セクション（レーダー + スコア + 特徴 + 口コミ + 評価点モーダル） ── */
import type { AxisWithDetails } from "@/components/result/RadarChart";

interface OverviewSectionProps {
  axes: AxisWithDetails[];
  highlights: string[];
  webVoices: { text: string; source: string; source_url?: string }[];
  onTabChange: (tab: string) => void;
  averageAxes?: { values: number[]; count: number } | null;
}

function OverviewSection({ axes, highlights, webVoices, onTabChange, averageAxes }: OverviewSectionProps) {
  const [showScoreHelp, setShowScoreHelp] = useState(false);

  return (
    <div className="px-5 sm:px-6 py-5">
      <div className="flex flex-col sm:flex-row items-stretch gap-4 sm:gap-6">
        {/* 左: レーダーチャート（背景付き） */}
        <div className="flex-shrink-0 flex flex-col items-center rounded-xl p-3 sm:p-4" style={{ background: "#f0f4f8" }}>
          <h2 className="text-[12px] font-black text-label mb-1 m-0">サービス評価<span className="text-[11px] font-bold text-muted ml-1.5">5つの観点からの充実度</span></h2>
          <div className="w-[300px] h-[310px] sm:w-[370px] sm:h-[385px]">
            <RadarSVGCompact axes={axes} averageValues={averageAxes?.values} averageCount={averageAxes?.count} />
          </div>
          <button
            onClick={() => setShowScoreHelp(true)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-muted hover:text-blue-600 bg-transparent border-none cursor-pointer p-0 transition-colors -mt-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            評価点について
          </button>
        </div>
        {/* 右: 特徴 + 口コミ */}
        <div className="w-full sm:flex-1 min-w-0 flex flex-col">
          {/* このサイトの特徴 */}
          {highlights.length > 0 && (
            <div>
              <h3 className="text-[11px] font-black text-label mb-2 m-0">このサイトの特徴</h3>
              <ul className="space-y-1.5">
                {highlights.slice(0, 3).map((h, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[12px] text-heading min-w-0">
                    <span className="text-blue-500 font-black mt-px flex-shrink-0">・</span>
                    <span className="font-bold break-words leading-relaxed">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* Web上の声 */}
          {webVoices.length > 0 && (
            <div className="border-t border-slate-200 pt-3 mt-3">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-[11px] font-black text-label m-0">ネットの声</h3>
                <span className="text-[11px] font-bold text-muted">{webVoices.length}件</span>
              </div>
              <p className="text-[11px] text-muted mb-2 flex items-center gap-1">
                要約について
                <InfoTip text="AIによるWeb検索結果の要約です。実際の投稿内容と異なる場合があります。出典元での確認を推奨します。" size={12} />
              </p>
              <div className="space-y-1.5">
                {(() => {
                  const NEG = /詐欺|危険|注意|被害|不安|サクラ|怪しい|ドタキャン|偽|ブロック|騙|最悪|出会えない|返金/;
                  const POS = /安全|問題ない|便利|信頼|使いやすい|おすすめ|満足|快適|丁寧|安心/;
                  type Voice = { text: string; source: string; source_url?: string };
                  type Tagged = Voice & { sentiment: "neg" | "pos" | "neutral" };
                  const tagged: Tagged[] = webVoices.map((v: Voice) => {
                    if (NEG.test(v.text)) return { ...v, sentiment: "neg" as const };
                    if (POS.test(v.text)) return { ...v, sentiment: "pos" as const };
                    return { ...v, sentiment: "neutral" as const };
                  });
                  const negs = tagged.filter(v => v.sentiment === "neg");
                  const poss = tagged.filter(v => v.sentiment === "pos");
                  const neutrals = tagged.filter(v => v.sentiment === "neutral");
                  const display: Tagged[] = [];
                  if (negs.length > 0 && poss.length > 0) {
                    display.push(negs[0], poss[0]);
                  } else if (negs.length > 0) {
                    display.push(...negs.slice(0, 2));
                  } else if (poss.length > 0) {
                    display.push(...poss.slice(0, 2));
                  } else {
                    display.push(...neutrals.slice(0, 2));
                  }
                  const cfg = { neg: { bg: "bg-red-50", icon: "▼", iconColor: "text-red-400" }, pos: { bg: "bg-green-50", icon: "▲", iconColor: "text-green-400" }, neutral: { bg: "bg-slate-50", icon: "―", iconColor: "text-slate-500" } };
                  return display.map((v, i) => {
                    const c = cfg[v.sentiment];
                    return (
                      <div key={i} className={`flex items-start gap-1.5 ${c.bg} rounded-lg px-2.5 py-1.5`}>
                        <span className={`${c.iconColor} text-[11px] mt-0.5 flex-shrink-0`}>{c.icon}</span>
                        <div>
                          <p className="text-[11px] text-heading leading-relaxed">{v.text}</p>
                          <p className="text-[11px] text-muted">参考：{v.source}</p>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
              <button onClick={() => onTabChange("口コミ")}
                className="mt-2 bg-transparent border-none text-[11px] font-bold text-blue-600 cursor-pointer p-0 underline">
                すべての口コミを見る →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 評価点モーダル */}
      {showScoreHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="score-help-title" onClick={() => setShowScoreHelp(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-white rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-300 px-5 py-3.5 flex items-center justify-between rounded-t-xl">
              <h3 id="score-help-title" className="text-sm font-black text-heading">評価点について</h3>
              <button onClick={() => setShowScoreHelp(false)} className="text-muted hover:text-heading bg-transparent border-none cursor-pointer p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-4 space-y-4">
              {/* 安全性グレードの見方 */}
              <div>
                <h4 className="text-xs font-bold text-heading mb-2.5 m-0">安全性グレード</h4>
                <div className="space-y-2">
                  {[
                    { grade: "A", label: "問題なし", color: "#16a34a", desc: "長期運営・特商法あり・信頼できる実績が確認されました" },
                    { grade: "B", label: "概ね安全", color: "#15803d", desc: "目立った問題は検出されていませんが、利用前に運営情報の確認を推奨します" },
                    { grade: "C", label: "注意が必要", color: "#d97706", desc: "複数の注意点が検出されています。特商法の記載や運営情報をよく確認してください" },
                    { grade: "D", label: "リスクあり", color: "#dc2626", desc: "フィッシングや偽装サイトの可能性があります。個人情報の入力は控えてください" },
                    { grade: "E", label: "高リスク", color: "#dc2626", desc: "詐欺・偽装サイトの強い疑いがあります。アクセスおよび取引は推奨しません" },
                  ].map((s, i) => (
                    <div key={i} className="flex items-start gap-2.5 py-1.5 border-b border-slate-50 last:border-b-0">
                      <span className="text-[14px] font-black w-[1.5em] text-center flex-shrink-0 pt-0.5" style={{ color: s.color }}>{s.grade}</span>
                      <div>
                        <span className="text-[11px] font-bold rounded px-2 py-0.5" style={{ color: s.color, background: `${s.color}15`, border: `1px solid ${s.color}30` }}>{s.label}</span>
                        <p className="text-[11px] text-body leading-relaxed mt-1">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {/* グレードの算出方法 */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-xs font-bold text-heading mb-1.5 m-0">グレードの算出方法</h4>
                <p className="text-[12px] text-body leading-relaxed">
                  ドメイン登録情報・SSL証明書・特商法の記載・サーバー所在地・HTML脅威スキャン・国民生活センター情報・Web上の評判・ユーザーレビューの8つのデータソースを総合的に分析し、安全性をA〜Eの5段階で判定します。
                </p>
              </div>
              {/* このサイトの内訳 */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-xs font-bold text-heading mb-3 m-0">このサイトの評価内訳</h4>
                <div className="space-y-3">
                  {axes.map((axis, i) => {
                    const color = barColor(axis.value);
                    return (
                      <div key={i} className="rounded-lg border border-slate-200 overflow-hidden">
                        <div className="flex items-center gap-2.5 px-3 py-2 bg-slate-50">
                          <span className="text-[12px] font-black text-heading">{axis.label}</span>
                          <span className="text-[13px] font-black ml-auto" style={{ color }}>{scoreLabel(axis.value)}</span>
                          <span className="text-[11px] text-muted">/ 5.0</span>
                        </div>
                        {axis.details.length > 0 && (
                          <div className="px-3 py-2 space-y-1">
                            {axis.details.map((d, j) => (
                              <div key={j} className="flex items-center gap-2 text-[11px]">
                                <span className={`flex-shrink-0 w-3.5 text-center font-black ${d.effect === "+" ? "text-green-500" : d.effect === "-" ? "text-red-500" : "text-slate-500"}`}>
                                  {d.effect === "+" ? "＋" : d.effect === "-" ? "−" : "・"}
                                </span>
                                <span className="font-bold text-label flex-shrink-0">{d.factor}</span>
                                <span className="text-body truncate">{d.value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* 5つの評価軸の説明 */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-xs font-bold text-heading mb-2 m-0">5つの評価軸</h4>
                <div className="space-y-2.5">
                  {[
                    { label: "運営実績", desc: "ドメインの登録年数を基に評価。5年以上の長期運営は高評価、30日未満の新規ドメインは低評価。上場企業・主要サービスは最高評価。" },
                    { label: "法的表記", desc: "特定商取引法に基づく表記（事業者名・所在地・連絡先）の有無を確認。ECサイトや有料サービスでは法的義務。" },
                    { label: "技術安全性", desc: "SSL証明書の種別（EV/OV/DV/無効）、サーバー所在地、TLD（ドメイン末尾）を総合的に分析。ブランド偽装や詐欺パターンの検出も反映。" },
                    { label: "外部評判", desc: "Web検索で収集した口コミ・評判と、ユーザーからの投稿を総合評価。詐欺報告やブランド偽装の検出は大幅に減点。" },
                    { label: "透明性", desc: "運営者情報の開示度を評価。会社名・所在地・設立年が明記されているか、上場企業かどうかを確認。情報が不透明なサイトは低評価。" },
                  ].map((item, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="text-[12px] font-black text-label w-[5em] flex-shrink-0 pt-0.5">{item.label}</span>
                      <p className="text-[12px] text-body leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-muted leading-relaxed border-t border-slate-200 pt-3">
                ※ 安全性グレードはAI分析・公開データベース・HTML解析を組み合わせた参考情報です。安全性を保証するものではありません。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
