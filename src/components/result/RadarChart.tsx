"use client";
import { D } from "@/lib/constants";
import { calcAxes } from "@/lib/calc-axes";
import type { Axis, AxisWithDetails, AxisDetail } from "@/lib/calc-axes";
import type { AiResult, RdapData, ServerData, ScoringResult, ReviewEntry } from "@/lib/scoring";

interface RadarChartProps {
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  scoring: ScoringResult;
  reviews: ReviewEntry[];
}

export function barColor(v: number): string {
  if (v >= 0.65) return D.safe;
  if (v >= 0.35) return "#d97706";
  return D.danger;
}

function barBg(v: number): string {
  if (v >= 0.65) return D.safeLight;
  if (v >= 0.35) return D.warnLight;
  return D.dangerLight;
}

export function scoreLabel(v: number): string {
  return (v * 5).toFixed(1);
}

export { calcAxes };
export type { Axis, AxisWithDetails, AxisDetail } from "@/lib/calc-axes";

/* ─── SVGレーダーチャート ─── */

/** コンパクト版（OpenWork風：ラベル+スコアを頂点に表示） */
export function RadarSVGCompact({ axes, averageValues, averageCount }: { axes: Axis[]; averageValues?: number[] | null; averageCount?: number }) {
  const cx = 200, cy = 195, maxR = 130, steps = 5;
  const n = axes.length;

  function polarToXY(i: number, r: number) {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  return (
    <svg viewBox="0 0 400 420" className="w-full h-full">
      {/* グリッド（白背景＋はっきりした線） */}
      {Array.from({ length: steps }, (_, s) => {
        const idx = steps - 1 - s;
        const r = (maxR / steps) * (idx + 1);
        const pts = Array.from({ length: n }, (_, i) => {
          const p = polarToXY(i, r);
          return `${p.x},${p.y}`;
        }).join(" ");
        return <polygon key={idx} points={pts} fill={idx === steps - 1 ? "#ffffff" : "none"} stroke="#94a3b8" strokeWidth="0.7" />;
      })}
      {/* 軸線 */}
      {Array.from({ length: n }, (_, i) => {
        const p = polarToXY(i, maxR);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth="0.7" />;
      })}
      {/* 平均データ面（破線・薄いオレンジ） */}
      {averageValues && averageValues.length === n && (
        <polygon
          points={averageValues.map((v, i) => { const p = polarToXY(i, Math.max(0.06, v) * maxR); return `${p.x},${p.y}`; }).join(" ")}
          fill="rgba(251,191,36,0.08)" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="5,3"
        />
      )}
      {/* このサイトのデータ面 */}
      <polygon
        points={axes.map((a, i) => { const p = polarToXY(i, Math.max(0.06, a.value) * maxR); return `${p.x},${p.y}`; }).join(" ")}
        fill="rgba(59,130,246,0.18)" stroke="#3b82f6" strokeWidth="2"
      />
      {/* 頂点ラベル + スコア */}
      {axes.map((a, i) => {
        const p = polarToXY(i, maxR + 38);
        return (
          <g key={i}>
            <text x={p.x} y={p.y - 4} textAnchor="middle" fontSize="15" fontWeight="800" fill="#334155">{a.label}</text>
            <text x={p.x} y={p.y + 17} textAnchor="middle" fontSize="18" fontWeight="900" fill={barColor(a.value)}>{scoreLabel(a.value)}</text>
          </g>
        );
      })}
      {/* 凡例 */}
      {averageValues && averageValues.length === n && (
        <g>
          <rect x="95" y="395" width="14" height="4" fill="rgba(59,130,246,0.4)" rx="1.5" />
          <text x="114" y="400" fontSize="12" fontWeight="700" fill="#475569">このサイト</text>
          <rect x="200" y="395" width="14" height="4" fill="rgba(245,158,11,0.4)" rx="1.5" stroke="#f59e0b" strokeWidth="0.6" strokeDasharray="2.5,1.5" />
          <text x="219" y="400" fontSize="12" fontWeight="700" fill="#475569">全サイト平均</text>
          {averageCount != null && averageCount <= 5 && (
            <text x="200" y="416" textAnchor="middle" fontSize="10" fill="#94a3b8">※ 平均値は{averageCount}件のデータに基づく参考値です</text>
          )}
        </g>
      )}
    </svg>
  );
}

/** フル版（ラベル+スコア付き、概要タブ等で使用） */
export function RadarSVG({ axes }: { axes: Axis[] }) {
  const cx = 100, cy = 100, maxR = 70, steps = 5;
  const n = axes.length;

  function polarToXY(i: number, r: number) {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  return (
    <svg viewBox="-10 -10 220 220" className="w-full h-full">
      {Array.from({ length: steps }, (_, s) => {
        const r = (maxR / steps) * (s + 1);
        const pts = Array.from({ length: n }, (_, i) => {
          const p = polarToXY(i, r);
          return `${p.x},${p.y}`;
        }).join(" ");
        return <polygon key={s} points={pts} fill={s === steps - 1 ? "#f8fafc" : "none"} stroke="#e2e8f0" strokeWidth="0.8" strokeDasharray={s < steps - 1 ? "3,3" : "0"} />;
      })}
      {Array.from({ length: n }, (_, i) => {
        const p = polarToXY(i, maxR);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e2e8f0" strokeWidth="0.8" />;
      })}
      <polygon
        points={axes.map((a, i) => { const p = polarToXY(i, Math.max(0.08, a.value) * maxR); return `${p.x},${p.y}`; }).join(" ")}
        fill="rgba(59,130,246,0.15)" stroke="#3b82f6" strokeWidth="2"
      />
      {axes.map((a, i) => {
        const p = polarToXY(i, Math.max(0.08, a.value) * maxR);
        return <circle key={i} cx={p.x} cy={p.y} r="4" fill="#fff" stroke="#3b82f6" strokeWidth="2" />;
      })}
      {axes.map((a, i) => {
        const p = polarToXY(i, maxR + 22);
        const color = barColor(a.value);
        return (
          <g key={i}>
            <text x={p.x} y={p.y - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">{a.label}</text>
            <text x={p.x} y={p.y + 9} textAnchor="middle" fontSize="12" fontWeight="900" fill={color}>{scoreLabel(a.value)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ─── 横棒グラフ（既存） ─── */
export default function ScoreBarPanel({ aiResult, rdap, server, scoring, reviews }: RadarChartProps) {
  const axes = calcAxes(aiResult, rdap, server, scoring, reviews);
  const avg = axes.reduce((s, a) => s + a.value, 0) / axes.length;

  return (
    <div className="bg-white border-2 border-slate-300 rounded-xl p-5 sm:p-6">
      <div className="flex items-center gap-5 sm:gap-6">
        {/* 総合スコア */}
        <div className="flex flex-col items-center flex-shrink-0">
          <p className="text-[11px] font-bold text-muted mb-1">総合</p>
          <p className="text-[32px] sm:text-[36px] font-black leading-none" style={{ color: barColor(avg) }}>
            {scoreLabel(avg)}
          </p>
          <p className="text-[10px] text-muted mt-0.5">/ 5.0</p>
        </div>

        {/* バーチャート */}
        <div className="flex-1 min-w-0">
          {axes.map((a, i) => (
            <div key={i} className={`flex items-center gap-2 ${i > 0 ? "mt-2" : ""}`}>
              <span className="text-[11px] sm:text-[12px] font-bold text-heading flex-shrink-0 whitespace-nowrap w-[4em] sm:w-[5em] text-right">{a.label}</span>
              {/* バー領域（目盛り付き） */}
              <div className="flex-1 h-[14px] sm:h-[16px] relative rounded-sm overflow-hidden" style={{ backgroundColor: "#f1f5f9" }}>
                {/* 目盛り線 1〜4 */}
                {[1, 2, 3, 4].map(tick => (
                  <div key={tick} className="absolute top-0 bottom-0 w-px z-[2]" style={{ left: `${tick * 20}%`, backgroundColor: "#cbd5e1" }} />
                ))}
                {/* 値バー */}
                <div
                  className="absolute top-0 left-0 h-full rounded-sm transition-all duration-500 z-[1]"
                  style={{ width: `${Math.max(2, a.value * 100)}%`, backgroundColor: barColor(a.value) }}
                />
              </div>
              <span className="text-[13px] sm:text-[14px] font-black w-7 text-right flex-shrink-0 tabular-nums" style={{ color: barColor(a.value) }}>
                {scoreLabel(a.value)}
              </span>
            </div>
          ))}
          {/* 目盛り数字 */}
          <div className="flex items-center gap-2 mt-1">
            <span className="flex-shrink-0 w-[4em] sm:w-[5em]" />
            <div className="flex-1 flex justify-between px-0">
              {[0, 1, 2, 3, 4, 5].map(n => (
                <span key={n} className="text-[9px] sm:text-[10px] text-muted font-bold" style={{ width: 0, textAlign: "center", display: "inline-block" }}>{n}</span>
              ))}
            </div>
            <span className="w-7 flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
