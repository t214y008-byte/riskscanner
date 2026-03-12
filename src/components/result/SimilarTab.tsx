"use client";
import { SIMILAR } from "@/lib/constants";
import type { Alternative } from "@/lib/scoring";
import { ExternalLink, ShieldCheck, Wrench, Sparkles } from "lucide-react";

interface SimilarTabProps {
  siteCategory?: string;
  alternatives?: Alternative[];
}

export default function SimilarTab({ siteCategory, alternatives }: SimilarTabProps) {
  const hasAlts = alternatives && alternatives.length > 0;

  return (
    <div className="space-y-6">
      {/* ─── AIおすすめ代替サービス ─── */}
      {hasAlts && (
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles className="w-4 h-4 text-blue-500" />
            <h2 className="text-sm font-bold text-heading">安全性の高い代替サービス</h2>
          </div>
          {siteCategory && (
            <p className="text-xs text-body mb-3">
              このサイトは <span className="font-semibold text-heading">「{siteCategory}」</span> と判定されました。同じカテゴリで信頼性の高いサービスをご紹介します。
            </p>
          )}
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 list-none m-0 p-0">
            {alternatives.map((alt, i) => (
              <li key={i}>
              <a href={alt.url} target="_blank" rel="noopener noreferrer"
                className="card p-4 no-underline hover:border-blue-200 hover:shadow-md transition-all group flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <span className="text-sm font-bold text-heading group-hover:text-blue-600 transition-colors">{alt.name}</span>
                  {alt.af && <span className="text-[8px] text-amber-500 bg-amber-50 border border-amber-200 rounded px-1 py-px font-bold ml-auto flex-shrink-0">PR</span>}
                </div>
                <p className="text-xs text-body leading-relaxed mb-2 flex-1">{alt.desc}</p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-green-600 bg-green-50 border border-green-200 rounded-full px-2 py-0.5 font-medium">{alt.reason}</span>
                </div>
              </a>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-muted mt-2">PRマークのあるリンクはアフィリエイトを含む場合があります。</p>
        </div>
      )}

      {/* ─── セキュリティツール ─── */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <Wrench className="w-4 h-4 text-muted" />
          <h2 className="text-sm font-bold text-heading">他のセキュリティツール・相談窓口</h2>
        </div>
        <p className="text-xs text-body mb-3">同じサイトを他のツールでもチェックしたり、被害時に相談できる窓口です。</p>
        <ul className="flex flex-col gap-2 list-none m-0 p-0">
          {SIMILAR.map((s, i) => (
            <li key={i}>
              <a href={s.url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-300 bg-white no-underline hover:border-slate-400 hover:bg-slate-50 transition-all group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-heading group-hover:text-blue-600 transition-colors">{s.name}</span>
                    <span className="text-[9px] text-muted bg-slate-100 rounded px-1.5 py-0.5 font-medium">{s.tag}</span>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed mt-0.5 truncate">{s.desc}</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 flex-shrink-0 transition-colors" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
