"use client";
import { useState } from "react";
import { VERDICTS, REASON_TAGS } from "@/lib/constants";
import type { ReviewEntry } from "@/lib/scoring";
import { timeAgo } from "@/lib/format";
import { ThumbsUp, ThumbsDown, Copy, Share2, MessageSquare, Send, User, Star, Search } from "lucide-react";
import InfoTip from "@/components/ui/InfoTip";

interface WebVoice {
  text: string;
  source: string;
  source_url?: string;
}

interface ReviewTabProps {
  domain: string;
  reviews: ReviewEntry[];
  onReview: (entry: ReviewEntry) => void;
  webVoices?: WebVoice[];
}

const RELATIONSHIPS = ["購入者", "閲覧のみ", "会員登録済み", "その他"];
const TEXT_CLAMP_LENGTH = 80;

function ExpandableText({ text, className }: { text: string; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  if (text.length <= TEXT_CLAMP_LENGTH) {
    return <p className={className}>{text}</p>;
  }
  return (
    <p className={className}>
      {expanded ? text : text.slice(0, TEXT_CLAMP_LENGTH) + "…"}
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-blue-500 text-[11px] font-semibold ml-1 bg-transparent border-none cursor-pointer p-0 hover:underline"
      >
        {expanded ? "閉じる" : "もっと見る"}
      </button>
    </p>
  );
}

function Stars({ count, size = 16, color = "#f59e0b" }: { count: number; size?: number; color?: string }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={i <= count ? "" : "opacity-20"}
          style={{ width: size, height: size, color: i <= count ? color : "#cbd5e1", fill: i <= count ? color : "none" }}
        />
      ))}
    </span>
  );
}

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="inline-flex gap-1" role="group" aria-label="星評価を選択" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          aria-label={`${i}つ星`}
          onMouseEnter={() => setHover(i)}
          onClick={() => onChange(i)}
          className="bg-transparent border-none p-0 cursor-pointer"
        >
          <Star
            style={{
              width: 24,
              height: 24,
              color: i <= (hover || value) ? "#f59e0b" : "#cbd5e1",
              fill: i <= (hover || value) ? "#f59e0b" : "none",
              transition: "color 0.1s, fill 0.1s",
            }}
          />
        </button>
      ))}
    </span>
  );
}

export default function ReviewTab({ domain, reviews, onReview, webVoices }: ReviewTabProps) {
  const [rvVerdict, setRvVerdict] = useState("");
  const [rvReasons, setRvReasons] = useState<string[]>([]);
  const [rvText, setRvText] = useState("");
  const [rvRating, setRvRating] = useState(0);
  const [rvNickname, setRvNickname] = useState("");
  const [rvRelationship, setRvRelationship] = useState("");
  const [posted, setPosted] = useState(false);

  const total = reviews.length;
  const safeC = reviews.filter(v => v.verdict === "safe").length;
  const riskC = total - safeC;
  const safePercent = total > 0 ? Math.round((safeC / total) * 100) : 0;
  const riskPercent = total > 0 ? 100 - safePercent : 0;

  // 平均星
  const rated = reviews.filter(r => r.rating && r.rating > 0);
  const avgRating = rated.length > 0 ? rated.reduce((s, r) => s + (r.rating || 0), 0) / rated.length : 0;

  // 星分布
  const starDist = [5, 4, 3, 2, 1].map(s => ({ star: s, count: rated.filter(r => r.rating === s).length }));

  const reasonCounts: Record<string, number> = {};
  for (const rv of reviews) for (const t of (rv.reasons || [])) reasonCounts[t] = (reasonCounts[t] || 0) + 1;

  function toggleReason(tag: string) {
    setRvReasons(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }

  function postReview() {
    if (!rvVerdict || rvRating === 0) return;
    onReview({
      verdict: rvVerdict,
      reasons: rvReasons,
      comment: rvText.slice(0, 200),
      ts: Date.now(),
      rating: rvRating,
      nickname: rvNickname.trim().slice(0, 20) || undefined,
      relationship: rvRelationship || undefined,
    });
    setPosted(true);
    setRvVerdict(""); setRvReasons([]); setRvText(""); setRvRating(0); setRvNickname(""); setRvRelationship("");
  }

  function copyShare() {
    navigator.clipboard?.writeText(`https://riskscanner.jp/check/${domain}`);
    alert("クリップボードにコピーしました。");
  }


  const webVoiceCount = webVoices?.length || 0;
  const totalVoices = total + webVoiceCount;

  return (
    <div className="space-y-5">
      {/* Web上の声を含む件数の説明 */}
      {total === 0 && webVoiceCount > 0 && (
        <div className="bg-white border border-slate-300 rounded-lg px-4 py-2.5 flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
          <p className="text-[11px] text-body leading-relaxed">
            ユーザーレビューはまだ投稿されていません。件数にはWeb検索から自動収集した声（{webVoiceCount}件）が含まれています。
          </p>
        </div>
      )}
      {total > 0 && webVoiceCount > 0 && (
        <div className="bg-white border border-slate-300 rounded-lg px-4 py-2.5 flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
          <p className="text-[11px] text-body leading-relaxed">
            口コミ件数（{totalVoices}件）にはユーザーレビュー {total}件 + ネットの声 {webVoiceCount}件が含まれます。
          </p>
        </div>
      )}

      {/* ─── 評価サマリー ─── */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5 sm:gap-8">
          {/* 左: 平均星 + 件数 */}
          <div className="flex-shrink-0 text-center sm:text-left">
            <p className="text-4xl font-bold text-heading leading-none">{avgRating > 0 ? avgRating.toFixed(1) : "—"}</p>
            <div className="mt-1.5 mb-1">
              <Stars count={Math.round(avgRating)} size={18} />
            </div>
            <p className="text-xs text-body">{total}件のレビュー</p>
          </div>

          {/* 右: 星分布 + 安全/危険 */}
          <div className="flex-1 space-y-3">
            {/* 星分布 */}
            <div className="space-y-1.5">
              {starDist.map(({ star, count }) => (
                <div key={star} className="flex items-center gap-2">
                  <span className="text-xs text-body w-4 text-right">{star}</span>
                  <Star style={{ width: 12, height: 12, color: "#f59e0b", fill: "#f59e0b" }} />
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: rated.length > 0 ? `${(count / rated.length) * 100}%` : "0%" }} />
                  </div>
                  <span className="text-xs text-body w-6 text-right">{count}</span>
                </div>
              ))}
            </div>

            {/* 安全/危険バー */}
            <div className="pt-3 border-t border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 w-14 flex-shrink-0">
                  <ThumbsUp className="w-3.5 h-3.5 text-green-500" />
                  <span className="text-xs font-semibold text-green-600">安全</span>
                </div>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-green-400 rounded-full transition-all" style={{ width: `${safePercent}%` }} />
                </div>
                <span className="text-xs text-body w-8 text-right">{safeC}件</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 w-14 flex-shrink-0">
                  <ThumbsDown className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-xs font-semibold text-red-600">危険</span>
                </div>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-red-400 rounded-full transition-all" style={{ width: `${riskPercent}%` }} />
                </div>
                <span className="text-xs text-body w-8 text-right">{riskC}件</span>
              </div>
            </div>
          </div>
        </div>

        {/* タグ集計 */}
        {Object.keys(reasonCounts).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-slate-200">
            {Object.entries(reasonCounts).sort((a, b) => b[1] - a[1]).map(([tag, cnt]) => (
              <span key={tag} className="text-xs text-body bg-slate-50 border border-slate-300 rounded-full px-3 py-1">
                {tag} <span className="text-muted">{cnt}</span>
              </span>
            ))}
          </div>
        )}

        {total < 5 && (
          <p className="text-[11px] text-muted mt-3 text-center">あと{5 - total}件のレビューで安全性グレードに参考反映されます</p>
        )}
      </div>

      {/* ─── 投稿フォーム ─── */}
      <form onSubmit={e => { e.preventDefault(); postReview(); }} className="card p-5 sm:p-6">
        <h2 className="text-sm font-bold text-heading mb-5 flex items-center gap-2">
          <Send className="w-4 h-4 text-blue-500" />
          レビューを投稿する
        </h2>

        {posted && (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-5 flex items-center gap-2">
            <ThumbsUp className="w-4 h-4 text-green-500" />
            <p className="text-sm text-green-600 font-semibold">投稿しました。ありがとうございます。</p>
          </div>
        )}

        {/* プロフィール */}
        <div className="mb-5 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <h3 className="text-xs font-bold text-heading mb-3 m-0">プロフィール（任意）</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-body mb-1 block">ニックネーム</label>
              <input
                value={rvNickname}
                onChange={e => setRvNickname(e.target.value.slice(0, 20))}
                placeholder="匿名"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white outline-none font-sans focus:border-blue-300 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-body mb-1 block">このサイトとの関係</label>
              <div className="flex flex-wrap gap-1.5">
                {RELATIONSHIPS.map(rel => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setRvRelationship(rvRelationship === rel ? "" : rel)}
                    className={`text-xs px-3 py-2 rounded-lg cursor-pointer transition-all ${
                      rvRelationship === rel
                        ? "bg-blue-50 border border-blue-300 text-blue-600 font-semibold"
                        : "bg-white border border-slate-200 text-body hover:bg-slate-50"
                    }`}
                  >
                    {rel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 安全/危険 選択 */}
        <p className="text-xs font-bold text-heading mb-2.5">このサイトは安全でしたか？</p>
        <div className="grid grid-cols-2 gap-3 mb-5">
          {VERDICTS.map(v => {
            const active = rvVerdict === v.id;
            return (
              <button key={v.id} onClick={() => { setRvVerdict(active ? "" : v.id); setRvReasons([]); }}
                className={`py-4 px-4 rounded-xl cursor-pointer text-center transition-all ${active ? "shadow-md scale-[1.02]" : "hover:bg-slate-50"}`}
                style={{ border: `2px solid ${active ? v.color : "#e2e8f0"}`, background: active ? v.bg : "white" }}>
                <div className="flex justify-center mb-2">
                  {v.id === "safe"
                    ? <ThumbsUp className={`w-6 h-6 ${active ? "" : "opacity-40"}`} style={{ color: active ? v.color : "#94a3b8" }} />
                    : <ThumbsDown className={`w-6 h-6 ${active ? "" : "opacity-40"}`} style={{ color: active ? v.color : "#94a3b8" }} />}
                </div>
                <p className="text-sm font-bold" style={{ color: active ? v.color : "#64748b" }}>{v.label}</p>
              </button>
            );
          })}
        </div>

        {/* 星評価 */}
        <div className="mb-5">
          <p className="text-xs font-bold text-heading mb-2">総合評価</p>
          <div className="flex items-center gap-3">
            <StarInput value={rvRating} onChange={setRvRating} />
            {rvRating > 0 && <span className="text-sm font-bold text-amber-600">{rvRating}.0</span>}
          </div>
        </div>

        {/* 理由タグ */}
        {rvVerdict && (
          <div className="mb-5">
            <p className="text-xs font-bold text-heading mb-2">理由を選択（任意・複数可）</p>
            <div className="flex flex-wrap gap-2">
              {(REASON_TAGS[rvVerdict] || []).map(tag => {
                const active = rvReasons.includes(tag);
                const vc = VERDICTS.find(v => v.id === rvVerdict);
                return (
                  <button key={tag} onClick={() => toggleReason(tag)}
                    className={`text-xs px-3.5 py-2 rounded-full cursor-pointer transition-all ${active ? "font-semibold shadow-sm" : ""}`}
                    style={{ border: `1.5px solid ${active ? vc?.color : "#e2e8f0"}`, background: active ? (vc?.bg || "white") : "white", color: active ? vc?.color : "#64748b" }}>
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* コメント */}
        <textarea value={rvText} onChange={e => setRvText(e.target.value.slice(0, 200))}
          placeholder="コメント（任意・200文字まで）"
          className="w-full p-3.5 border border-slate-200 rounded-xl text-sm bg-slate-50 resize-none h-24 outline-none font-sans leading-relaxed focus:border-blue-300 focus:bg-white transition-colors" />
        <div className="flex justify-between items-center mt-2.5">
          <span className="text-[11px] text-muted">{rvText.length}/200</span>
          <button type="submit" disabled={!rvVerdict || rvRating === 0}
            className={`border-none text-white rounded-lg px-6 py-2.5 text-sm font-bold cursor-pointer transition-all flex items-center gap-1.5 ${rvVerdict && rvRating > 0 ? "bg-blue-600 hover:bg-blue-700 shadow-sm" : "bg-slate-300 cursor-default"}`}>
            <Send className="w-3.5 h-3.5" /> 投稿する
          </button>
        </div>
        <p className="text-[11px] text-muted mt-3 leading-relaxed">投稿内容は全ユーザーと共有されます。虚偽・荒らし投稿はお控えください。</p>
      </form>

      {/* ─── ネットの声 ─── */}
      {webVoices && webVoices.length > 0 && (
        <WebVoicesSection voices={webVoices} />
      )}

      {/* ─── レビュー一覧 ─── */}
      <div className="card overflow-hidden">
        <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-xs font-bold text-heading">みんなのレビュー</h2>
          <span className="text-xs text-body">{total}件</span>
        </div>

        {total === 0 ? (
          <div className="py-14 text-center">
            <MessageSquare className="w-8 h-8 text-slate-200 mx-auto mb-3" />
            <p className="text-sm text-body mb-1">まだレビューがありません</p>
            <p className="text-xs text-muted">上のフォームから最初のレビューを投稿しましょう</p>
          </div>
        ) : (
          <ul className="list-none m-0 p-0">
            {reviews.map((rv, i) => {
              const vc = VERDICTS.find(v => v.id === rv.verdict);
              const isSafe = rv.verdict === "safe";
              const displayName = rv.nickname || "匿名ユーザー";
              return (
                <li key={i} className={`px-5 sm:px-6 py-5 ${i < reviews.length - 1 ? "border-b border-slate-200" : ""}`}>
                  {/* ヘッダー */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${isSafe ? "bg-green-100" : "bg-red-100"}`}>
                      <User className={`w-4.5 h-4.5 ${isSafe ? "text-green-500" : "text-red-500"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-heading">{displayName}</span>
                        {rv.relationship && (
                          <span className="text-[11px] text-body bg-slate-100 rounded px-1.5 py-0.5">{rv.relationship}</span>
                        )}
                        <span className="text-[11px] text-muted">{timeAgo(rv.ts)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {rv.rating && rv.rating > 0 && <Stars count={rv.rating} size={14} />}
                        <div className="flex items-center gap-1">
                          {isSafe
                            ? <ThumbsUp className="w-3 h-3 text-green-500" />
                            : <ThumbsDown className="w-3 h-3 text-red-500" />}
                          <span className="text-xs font-bold" style={{ color: vc?.color }}>{vc?.label}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 理由タグ */}
                  {rv.reasons && rv.reasons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2.5 ml-12">
                      {rv.reasons.map(t => (
                        <span key={t} className={`text-[11px] font-medium rounded-full px-2.5 py-0.5 ${isSafe ? "text-green-600 bg-green-50 border border-green-200" : "text-red-600 bg-red-50 border border-red-200"}`}>
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* コメント */}
                  {rv.comment && (
                    <div className="ml-12">
                      <ExpandableText text={rv.comment} className="text-sm text-body leading-relaxed" />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ─── シェアカード ─── */}
      <div className="card bg-blue-50 border-blue-200 p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-2">
          <Share2 className="w-4 h-4 text-blue-600" />
          <p className="text-sm font-bold text-blue-600">結果をシェアして被害を防ぐ</p>
        </div>
        <p className="text-sm text-blue-500 leading-relaxed mb-3">このページのURLを広めることで、同じサイトを調べた人が被害に遭うのを防げます。</p>
        <div className="flex gap-2">
          <input readOnly value={`https://riskscanner.jp/check/${domain}`}
            className="flex-1 bg-white border border-blue-200 rounded-lg px-3 py-2.5 text-xs outline-none min-w-0" />
          <button onClick={copyShare}
            className="bg-blue-600 hover:bg-blue-700 border-none text-white rounded-lg px-5 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap flex items-center gap-1.5 transition-colors">
            <Copy className="w-3.5 h-3.5" /> コピー
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Web上の声セクション（5件超はサマリータグ+折りたたみ） ── */

const VOICE_NEG = /詐欺|危険|注意|被害|不安|サクラ|怪しい|ドタキャン|偽|ブロック|騙|最悪|出会えない|返金|トラブル|遅い|対応悪|解約/;
const VOICE_POS = /安全|問題ない|便利|信頼|使いやすい|おすすめ|満足|快適|丁寧|安心|良い対応|迅速/;

function classifyVoice(text: string): "neg" | "pos" | "neutral" {
  if (VOICE_NEG.test(text)) return "neg";
  if (VOICE_POS.test(text)) return "pos";
  return "neutral";
}

function WebVoicesSection({ voices }: { voices: WebVoice[] }) {
  const [expanded, setExpanded] = useState(false);
  const INITIAL_SHOW = 4;
  const needFold = voices.length > INITIAL_SHOW;
  const shown = expanded ? voices : voices.slice(0, INITIAL_SHOW);

  // サマリータグ集計
  const negCount = voices.filter(v => classifyVoice(v.text) === "neg").length;
  const posCount = voices.filter(v => classifyVoice(v.text) === "pos").length;
  const neutralCount = voices.length - negCount - posCount;

  // ソース集計
  const srcCounts: Record<string, number> = {};
  for (const v of voices) srcCounts[v.source] = (srcCounts[v.source] || 0) + 1;

  return (
    <div className="bg-white border-2 border-slate-300 rounded-xl overflow-hidden">
      <div className="px-5 sm:px-6 py-3.5 border-b-2 border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-slate-600" />
          <h2 className="text-xs font-black text-heading">ネットの声</h2>
          <span className="text-[10px] font-bold text-muted ml-auto">{voices.length}件</span>
        </div>
        <p className="text-[10px] text-muted mt-1 leading-relaxed flex items-center gap-1">
          要約について
          <InfoTip text="AIによるWeb検索結果の要約です。要約の過程で、実際の投稿内容と異なる表現や、存在しない情報が含まれる場合があります（ハルシネーション）。出典元での確認を推奨します。" />
        </p>

        {/* サマリータグ */}
        {voices.length >= 3 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {negCount > 0 && (
              <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">ネガティブ {negCount}件</span>
            )}
            {posCount > 0 && (
              <span className="text-[10px] font-bold text-green-600 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">ポジティブ {posCount}件</span>
            )}
            {neutralCount > 0 && (
              <span className="text-[10px] font-bold text-label bg-slate-100 border border-slate-300 rounded-full px-2 py-0.5">中立 {neutralCount}件</span>
            )}
            <span className="text-[9px] text-muted ml-1">
              出典: {Object.entries(srcCounts).map(([s, c]) => `${s}(${c})`).join("・")}
            </span>
          </div>
        )}
      </div>
      <div className="divide-y divide-dashed divide-slate-200">
        {shown.map((v, i) => {
          const sentiment = classifyVoice(v.text);
          const dotColor = sentiment === "neg" ? "text-red-400" : sentiment === "pos" ? "text-green-400" : "text-slate-500";
          return (
            <div key={i} className="px-5 sm:px-6 py-3.5 flex items-start gap-3">
              <span className={`text-lg leading-none mt-0.5 ${dotColor}`}>&ldquo;</span>
              <div className="flex-1 min-w-0">
                <ExpandableText text={v.text} className="text-sm text-heading leading-relaxed" />
                <span className="text-[10px] text-muted mt-1 block">参考：{v.source}</span>
              </div>
            </div>
          );
        })}
      </div>
      {needFold && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full py-3 text-[12px] font-bold text-blue-600 bg-slate-50 border-t-2 border-slate-200 cursor-pointer hover:bg-blue-50 transition-colors border-b-0 border-l-0 border-r-0"
        >
          {expanded ? "閉じる" : `残り${voices.length - INITIAL_SHOW}件を表示`}
        </button>
      )}
    </div>
  );
}
