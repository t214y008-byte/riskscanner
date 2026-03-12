"use client";
import { D, RISK_CFG, riskGrade, isFraudulent } from "@/lib/constants";
import type { AiResult, RdapData, ServerData, ScoringResult, Signal } from "@/lib/scoring";
import type { ThreatFinding } from "@/lib/threat-scan";
import Section from "@/components/ui/Section";
import SrcBadge from "@/components/ui/SrcBadge";
import { ShieldAlert, AlertTriangle, Lightbulb, CircleAlert, CircleCheck } from "lucide-react";

const SEVERITY_CFG = {
  high:   { color: D.danger, bg: D.dangerLight, border: "#fecaca", label: "危険" },
  medium: { color: D.warn,   bg: D.warnLight,   border: "#fde68a", label: "注意" },
  low:    { color: "#6b7280", bg: "#f9fafb",     border: D.border,  label: "情報" },
};

/** effectの符号から影響度を判定（点数は非公開） */
function classifySignal(s: Signal): "risk" | "safe" | "neutral" {
  const num = parseInt(s.effect.replace(/[^-+\d]/g, ""), 10);
  if (isNaN(num) || num === 0) return "neutral";
  return num > 0 ? "risk" : "safe";
}

/** effectの絶対値から影響の大きさを判定 */
function impactLevel(s: Signal): "large" | "medium" | "small" {
  const num = Math.abs(parseInt(s.effect.replace(/[^-+\d]/g, ""), 10) || 0);
  if (num >= 20) return "large";
  if (num >= 10) return "medium";
  return "small";
}

const IMPACT_LABEL = {
  large:  { risk: "リスク要因（大）", safe: "安全要因（大）" },
  medium: { risk: "リスク要因（中）", safe: "安全要因（中）" },
  small:  { risk: "リスク要因（小）", safe: "安全要因（小）" },
} as const;

function InfoRow({ label, value, color }: { label: string; value?: string | null; color?: string }) {
  const empty = !value || value === "不明";
  return (
    <div className="flex justify-between items-center py-3 border-b border-slate-200 last:border-b-0">
      <span className="text-[13px] text-body">{label}</span>
      <span className={`text-[13px] font-medium ${empty ? "text-muted" : ""}`} style={empty ? {} : { color: color || "var(--color-heading)" }}>
        {empty ? "—" : value}
      </span>
    </div>
  );
}

interface DetailCheckTabProps {
  aiResult: AiResult;
  rdap?: RdapData | null;
  server?: ServerData | null;
  scoring?: ScoringResult;
  threatFindings?: ThreatFinding[];
  onTabChange?: (tab: string) => void;
}

export default function DetailCheckTab({ aiResult, rdap, server, scoring, threatFindings, onTabChange }: DetailCheckTabProps) {
  const r = scoring ? (RISK_CFG[scoring.finalRisk] || RISK_CFG.low) : RISK_CFG.low;
  const fraud = isFraudulent(aiResult, scoring?.hardRule);
  const g = scoring ? riskGrade(scoring.finalScore, fraud) : null;

  // signalsをリスク要因・安全要因に分類
  const riskSignals = scoring?.signals.filter(s => classifySignal(s) === "risk") || [];
  const safeSignals = scoring?.signals.filter(s => classifySignal(s) === "safe") || [];

  return (
    <div className="space-y-4">
      {/* 判定根拠 */}
      {scoring && (
        <div className="bg-white border-2 border-slate-300 rounded-xl overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 border-b-2 border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2">
              <CircleAlert className="w-4 h-4" style={{ color: g?.color }} />
              <h2 className="text-[13px] font-black text-heading">安全性の判定根拠</h2>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded ml-auto" style={{ color: g?.color, background: g?.bg, border: `1px solid ${g?.border}` }}>
                {g?.grade} — {g?.label}
              </span>
            </div>
            {g?.desc && (
              <p className="text-[11px] text-body mt-1.5 leading-relaxed">{g.desc}</p>
            )}
          </div>
          <div className="px-5 sm:px-6 py-4">
            {/* リスク要因 */}
            {riskSignals.length > 0 && (
              <div className="mb-4">
                <p className="text-[11px] font-bold text-red-600 mb-2">リスク要因（{riskSignals.length}件）</p>
                <div className="flex flex-col gap-1.5">
                  {riskSignals.map((s, i) => {
                    const impact = impactLevel(s);
                    return (
                      <div key={i} className="flex items-start gap-2.5 py-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0 mt-1.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] text-heading leading-relaxed">{s.label}</span>
                            <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-200 rounded px-1.5 py-0.5 flex-shrink-0">{IMPACT_LABEL[impact].risk}</span>
                          </div>
                        </div>
                        <SrcBadge src={s.src} tiny />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 安全要因 */}
            {safeSignals.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-green-600 mb-2">安全要因（{safeSignals.length}件）</p>
                <div className="flex flex-col gap-1.5">
                  {safeSignals.map((s, i) => {
                    const impact = impactLevel(s);
                    return (
                      <div key={i} className="flex items-start gap-2.5 py-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0 mt-1.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] text-heading leading-relaxed">{s.label}</span>
                            <span className="text-[10px] font-bold text-green-600 bg-green-50 border border-green-200 rounded px-1.5 py-0.5 flex-shrink-0">{IMPACT_LABEL[impact].safe}</span>
                          </div>
                        </div>
                        <SrcBadge src={s.src} tiny />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 文脈的リスク特徴（scam_signals） */}
            {aiResult.scam_signals && aiResult.scam_signals.length > 0 && (
              <div className="mb-4 rounded-lg p-3.5" style={{ background: "#FFF7ED", border: "1px solid #FED7AA" }}>
                <div className="flex items-center gap-2 mb-2.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <p className="text-[11px] font-black text-amber-800 m-0">詐欺サイトに共通する特徴を{aiResult.scam_signals.length}件検出</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {aiResult.scam_signals.map((sig: string, i: number) => (
                    <span key={i} className="text-[11px] font-bold text-amber-700 bg-amber-100 border border-amber-300 rounded-full px-2.5 py-1">{sig}</span>
                  ))}
                </div>
                <p className="text-[10px] text-amber-600 mt-2 m-0 leading-relaxed">※ 消費者庁・警察庁が公表する詐欺サイトの特徴に基づく判定です</p>
              </div>
            )}

            {/* ハードルール（国民生活センター・Safe Browsing）の場合 */}
            {scoring.hardRule && scoring.signals.length > 0 && riskSignals.length === 0 && safeSignals.length === 0 && (
              <div className="flex items-start gap-2.5 py-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0 mt-1.5" />
                <span className="text-[13px] text-heading leading-relaxed">{scoring.signals[0].label}</span>
                <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-200 rounded px-1.5 py-0.5 flex-shrink-0">確定要因</span>
                <SrcBadge src={scoring.signals[0].src} tiny />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 脅威スキャン結果 */}
      {threatFindings && threatFindings.length > 0 && (
        <Section title="技術的脅威の検出" action={<SrcBadge src="site" tiny />}>
          <div className="flex flex-col gap-2">
            {threatFindings.map((f, i) => {
              const s = SEVERITY_CFG[f.severity];
              return (
                <div key={i} className="flex items-start gap-3 rounded-lg p-3" style={{ background: s.bg, border: `1px solid ${s.border}` }}>
                  <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: s.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-bold text-heading">{f.label}</span>
                      <span className="text-[10px] font-bold rounded px-1.5 py-0.5" style={{ color: s.color, background: "#fff", border: `1px solid ${s.border}` }}>{s.label}</span>
                    </div>
                    <p className="text-[11px] text-body leading-relaxed">{f.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {/* 脅威なしの場合 */}
      {threatFindings && threatFindings.length === 0 && (
        <Section title="技術的脅威の検出" action={<SrcBadge src="site" tiny />}>
          <div className="flex items-center gap-2 py-2">
            <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <span className="text-green-600 text-xs font-bold">✓</span>
            </div>
            <p className="text-xs text-body">不審なリダイレクト・隠しiframe・難読化スクリプト等の技術的脅威は検出されませんでした</p>
          </div>
        </Section>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 左カラム: 客観データ */}
        <div className="flex flex-col gap-4">
          {scoring && (
            <div className="bg-white border-2 border-slate-300 rounded-xl p-5 sm:p-6">
              <h3 className="text-xs font-bold text-heading mb-4 m-0">判定データ</h3>
              <InfoRow label="ドメイン登録" value={rdap?.registered} />
              <InfoRow label="運営年数" value={rdap?.ageDays != null ? `${rdap.ageYears}年（${rdap.ageDays}日）` : undefined} />
              <InfoRow label="特商法" value={{ present: "記載あり", absent: "記載なし", unknown: undefined }[aiResult.tokushoho]} color={aiResult.tokushoho === "present" ? "#16a34a" : aiResult.tokushoho === "absent" ? "#dc2626" : undefined} />
              <InfoRow label="SSL証明書" value={{ ev: "EV（厳格）", ov: "OV（企業認証）", dv: "DV（標準）", invalid: "無効", unknown: undefined }[aiResult.ssl]} color={aiResult.ssl === "invalid" ? "#dc2626" : undefined} />
              <InfoRow label="サーバー" value={server ? `${server.country} · ${server.city}` : undefined} />
              <InfoRow label="サーバー運営" value={server?.org || server?.isp} />
            </div>
          )}

          {scoring && onTabChange && (
            <div className="px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-300">
              <p className="text-[11px] text-body leading-relaxed">
                データはRDAP・IPアドレス・Web検索・AIから取得しています。
                <button onClick={() => onTabChange("運営情報")} className="bg-transparent border-none text-blue-600 cursor-pointer p-0 text-[11px] underline ml-1">詳細を見る</button>
              </p>
            </div>
          )}
        </div>

        {/* 右カラム: 注意点・ヒント */}
        <div className="flex flex-col gap-4">
          {aiResult.warnings?.length > 0 && (
            <div className="bg-white border-2 border-slate-300 rounded-xl p-5 sm:p-6">
              <h3 className="text-xs font-black text-heading mb-4 m-0">注意点</h3>
              <div className="divide-y divide-dashed divide-slate-300">
                {aiResult.warnings.map((w: string, i: number) => (
                  <div key={i} className={`flex gap-3 items-start ${i > 0 ? "pt-3" : ""} ${i < aiResult.warnings.length - 1 ? "pb-3" : ""}`}>
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <span className="text-[13px] text-body leading-relaxed">{w}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {aiResult.tips?.length > 0 && (
            <div className="bg-white border-2 border-slate-300 rounded-xl p-5 sm:p-6">
              <h3 className="text-xs font-black text-heading mb-4 m-0">確認のヒント</h3>
              <div className="divide-y divide-dashed divide-slate-300">
                {aiResult.tips.map((t: string, i: number) => (
                  <div key={i} className={`flex gap-3 items-start ${i > 0 ? "pt-3" : ""} ${i < aiResult.tips.length - 1 ? "pb-3" : ""}`}>
                    <Lightbulb className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-[13px] text-body leading-relaxed">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
