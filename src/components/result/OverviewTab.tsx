"use client";
import { D, VERDICTS } from "@/lib/constants";
import type { AiResult, RdapData, ServerData, ScoringResult, ReviewEntry } from "@/lib/scoring";
import ScoreBarPanel from "@/components/result/RadarChart";
import SrcBadge from "@/components/ui/SrcBadge";
import InfoTip from "@/components/ui/InfoTip";
import { timeAgo } from "@/lib/format";
import { MessageSquare, ClipboardCheck, ShieldAlert } from "lucide-react";

interface OverviewTabProps {
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  scoring: ScoringResult;
  reviews: ReviewEntry[];
  onTabChange: (tab: string) => void;
}

export default function OverviewTab({ aiResult, rdap, server, scoring, reviews, onTabChange }: OverviewTabProps) {
  const total = reviews.length;
  const safeC = reviews.filter(v => v.verdict === "safe").length;
  const riskC = total - safeC;

  const checks = aiResult.checks || [];

  return (
    <div className="space-y-4">
      {/* 項目別評価（レーダーチャート） */}
      <ScoreBarPanel aiResult={aiResult} rdap={rdap} server={server} scoring={scoring} reviews={reviews} />

      {/* 文脈的リスク特徴（scam_signals） */}
      {aiResult.scam_signals && aiResult.scam_signals.length > 0 && (
        <div className="bg-white border-2 border-amber-300 rounded-xl overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 border-b-2 border-amber-200 bg-amber-50 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h2 className="text-[13px] font-black text-amber-800">詐欺サイトに共通する特徴を検出</h2>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5 ml-auto">{aiResult.scam_signals.length}件</span>
          </div>
          <div className="px-5 sm:px-6 py-4">
            <div className="flex flex-wrap gap-1.5 mb-3">
              {aiResult.scam_signals.map((sig: string, i: number) => (
                <span key={i} className="text-[11px] font-bold text-amber-700 bg-amber-100 border border-amber-300 rounded-full px-2.5 py-1">{sig}</span>
              ))}
            </div>
            <p className="text-[10px] text-amber-600 m-0 leading-relaxed">消費者庁・警察庁が公表する詐欺サイトの特徴に基づくAI判定です。詳細は「詳細チェック」タブをご確認ください。</p>
          </div>
        </div>
      )}

      {/* 調査レポート（5軸に対応する項目別の詳細） */}
      {checks.length > 0 && (
        <div className="bg-white border-2 border-slate-300 rounded-xl overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 border-b-2 border-slate-200 bg-slate-50 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-blue-600" />
            <h2 className="text-[13px] font-black text-heading">調査レポート</h2>
            <span className="text-[11px] text-muted ml-auto flex items-center gap-1.5">
              {checks.length}項目
              <InfoTip text="各項目の右にあるバッジは情報源を示します。「RDAP」「サーバー」は実データ、「サイト」はサイトから直接確認、「AI推測」はAIによる推定で不正確な場合があります。" />
            </span>
          </div>
          <div className="divide-y divide-slate-200">
            {checks.map((c: { label: string; result: string; risk: string; source: string }, i: number) => {
              const riskColor = c.risk === "high" ? D.danger : c.risk === "medium" ? D.warn : D.safe;
              const riskBg = c.risk === "high" ? "bg-red-50" : c.risk === "medium" ? "bg-amber-50" : "bg-green-50";
              const riskBorder = c.risk === "high" ? "border-red-200" : c.risk === "medium" ? "border-amber-200" : "border-green-200";
              const riskLabel = c.risk === "high" ? "要注意" : c.risk === "medium" ? "注意" : "問題なし";
              return (
                <div key={i} className="px-5 sm:px-6 py-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${riskBg} border ${riskBorder}`} style={{ color: riskColor }}>{riskLabel}</span>
                    <span className="text-[13px] font-black text-heading">{c.label}</span>
                    <SrcBadge src={c.source} tiny />
                  </div>
                  <p className="text-[13px] text-body leading-relaxed">{c.result}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* レビュー抜粋 */}
      <div className="bg-white border-2 border-slate-300 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold text-heading m-0">ユーザーレビュー（{total}件）</h2>
          <button onClick={() => onTabChange("口コミ")} className="bg-transparent border-none text-[11px] text-blue-600 cursor-pointer p-0 underline">
            {total > 0 ? "すべて見る" : "投稿する"}
          </button>
        </div>

        {total === 0 ? (
          <div className="text-center py-5">
            <MessageSquare className="w-6 h-6 text-slate-200 mx-auto mb-2" />
            <p className="text-[13px] text-muted">まだレビューがありません</p>
          </div>
        ) : (
          <>
            <div className="flex gap-5 mb-4">
              <span className="text-[13px] text-heading"><span className="font-bold text-green-600">{safeC}</span> 安全</span>
              <span className="text-[13px] text-heading"><span className="font-bold text-red-600">{riskC}</span> 危険</span>
            </div>
            {reviews.slice(0, 3).map((rv, i) => {
              const vc = VERDICTS.find(v => v.id === rv.verdict);
              const agoStr = timeAgo(rv.ts);
              return (
                <div key={i} className={`py-3 ${i > 0 ? "border-t border-slate-200" : ""}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold" style={{ color: vc?.color }}>{vc?.label}</span>
                    <span className="text-[11px] text-muted ml-auto">{agoStr}</span>
                  </div>
                  {rv.comment && <p className="text-[13px] text-body leading-relaxed">{rv.comment}</p>}
                </div>
              );
            })}
            {total > 3 && <p className="text-[11px] text-muted text-center mt-2">他{total - 3}件</p>}
          </>
        )}
      </div>
    </div>
  );
}
