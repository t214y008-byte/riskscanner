"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import { D } from "@/lib/constants";
import { hero, faqs, alerts, categories } from "@/content/top-page";
import { IoShieldCheckmark, IoSwapHorizontal, IoChatbubbles, IoChevronDown, IoChevronForward, IoWarning, IoAlertCircle } from "react-icons/io5";
import { HiOutlineGlobeAlt, HiOutlineDocumentText, HiOutlineServer, HiOutlineCpuChip } from "react-icons/hi2";
import { BsShieldLock, BsPeople } from "react-icons/bs";

export default function TopPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [searchMode, setSearchMode] = useState<"url" | "keyword">("url");

  const go = (raw: string) => { const d = raw.replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim().toLowerCase(); if (d) router.push(`/check/${encodeURIComponent(d)}`); };
  const ks = (raw: string) => { const q = raw.trim(); if (q) router.push(`/search?q=${encodeURIComponent(q)}`); };
  const submit = () => { const v = inputRef.current?.value || ""; searchMode === "url" ? go(v) : ks(v); };

  const POP_URL = ["amazon.co.jp", "rakuten.co.jp", "mercari.com", "shein.com", "temu.com"];
  const POP_KW = ["SHEIN", "Temu", "メルカリ", "Qoo10", "ZOZOTOWN"];

  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: D.bg }}>

      {/* ── ヘッダー ── */}
      <header className="bg-white sticky top-0 z-50" style={{ borderBottom: `3px solid ${D.primary}` }}>
        <div className="max-w-[1100px] mx-auto px-4 h-[52px] sm:h-[56px] flex items-center justify-between">
          <Link href="/" className="no-underline flex items-center gap-2">
            <IoShieldCheckmark size={22} color={D.primary} />
            <span className="text-[16px] sm:text-[18px]" style={{ fontWeight: 900, color: D.h, letterSpacing: "-0.5px" }}>RISK SCANNER</span>
          </Link>
          <nav className="hidden sm:flex items-center">
            {[["#value","特長"],["#howto","使い方"],["#category","カテゴリ"],["#alerts","注意喚起"],["#faq","FAQ"]].map(([h,l]) => (
              <button key={h} onClick={() => document.querySelector(h)?.scrollIntoView({behavior:"smooth"})}
                className="text-[14px] sm:text-[15px]" style={{ color: D.body, background: "none", border: "none", cursor: "pointer", padding: "16px 14px" }}>{l}</button>
            ))}
          </nav>
        </div>
      </header>

      <main>

      {/* ── ヒーロー ── */}
      <section style={{ position: "relative", overflow: "hidden" }}>
        <Image src="/img/hero-bg3.jpg" alt="" fill style={{ objectFit: "cover", objectPosition: "center" }} priority />
        <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(10,40,70,0.78)" }} />
        <div className="max-w-[1100px] mx-auto px-4 py-10 sm:py-24 relative z-10">
          <div className="max-w-[660px]">
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <IoShieldCheckmark size={18} color={D.yellow} />
              <span className="text-[12px] sm:text-[14px]" style={{ color: "rgba(255,255,255,0.75)", fontWeight: 500 }}>無料・登録不要のサイト安全性チェックツール</span>
            </div>
            <h1 className="text-[28px] sm:text-[48px] mb-3 sm:mb-5" style={{ fontWeight: 900, color: D.surface, lineHeight: 1.25, letterSpacing: "-1.5px" }}>
              そのサイト、安全？<br />
              <span style={{ color: D.yellow }}>URLを入れるだけ</span>で分かる。
            </h1>
            <p className="text-[14px] sm:text-[16px] mb-6 sm:mb-8" style={{ color: "rgba(255,255,255,0.9)", lineHeight: 1.8 }}>
              8つのデータソースからAIがリスクを自動診断。<br className="hidden sm:block" />
              さらに、<strong style={{ color: D.yellow }}>より安全な代替サービス</strong>も一緒に見つかります。
            </p>

            {/* 検索ボックス */}
            <form onSubmit={e => { e.preventDefault(); submit(); }} className="p-3 sm:p-5 rounded-lg" style={{ backgroundColor: D.surface, boxShadow: "0 4px 24px rgba(0,0,0,0.2)" }}>
              <div className="flex gap-4 mb-2 sm:mb-3" role="tablist" aria-label="検索モード切替">
                {(["url","keyword"] as const).map(m => (
                  <button key={m} type="button" role="tab" aria-selected={searchMode===m} onClick={() => setSearchMode(m)} className="text-[13px] sm:text-[14px]" style={{
                    padding: "6px 0", fontWeight: 700, cursor: "pointer",
                    border: "none", borderBottom: searchMode===m ? `2px solid ${D.primary}` : "2px solid transparent",
                    backgroundColor: "transparent", color: searchMode===m ? D.primary : D.cap,
                  }}>{m === "url" ? "URL診断" : "サービス名検索"}</button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <label htmlFor="hero-search" className="sr-only">{searchMode === "url" ? "診断するURLを入力" : "検索するサービス名を入力"}</label>
                <input id="hero-search" ref={inputRef}
                  placeholder={searchMode === "url" ? "例: https://example.com" : "例: SHEIN、Temu、メルカリ"}
                  className="text-[15px] sm:text-[16px]"
                  style={{ flex: 1, border: `1px solid ${D.border}`, borderRadius: 6, padding: "11px 14px", outline: "none", color: D.t, fontFamily: "inherit", minWidth: 0 }} />
                <button type="submit" className="text-[15px] sm:text-[16px] py-3 sm:py-0 sm:px-8" style={{ backgroundColor: D.green, color: D.surface, border: "none", borderRadius: 30, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                  {searchMode === "url" ? "診断する" : "検索する"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-3">
                <span className="text-[12px] sm:text-[13px]" style={{ color: D.cap }}>{searchMode === "url" ? "人気:" : "急上昇:"}</span>
                {(searchMode === "url" ? POP_URL : POP_KW).map((tag, i) => (
                  <button key={i} type="button" onClick={() => searchMode === "url" ? go(tag) : ks(tag)}
                    className="text-[12px] sm:text-[13px]" style={{ color: D.primary, background: "none", border: "none", cursor: "pointer", padding: 0, textDecoration: "underline" }}>{tag}</button>
                ))}
              </div>
            </form>
            <div className="flex gap-3 sm:gap-4 mt-3 text-[11px] sm:text-[13px]" style={{ color: "rgba(255,255,255,0.6)" }}>
              {hero.notes.map((n, i) => <span key={i}>{n}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* ── できること ── */}
      <section id="value" className="bg-white" style={{ borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-10 sm:py-16">
          <h2 className="text-[20px] sm:text-[28px] text-center mb-2" style={{ fontWeight: 900, color: D.h }}>RISK SCANNERでできること</h2>
          <p className="text-[14px] sm:text-[16px] text-center mb-8 sm:mb-11" style={{ color: D.sub }}>診断して終わりじゃない。次のアクションまでサポート。</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-0" style={{ border: `1px solid ${D.border}` }}>
            {[
              {
                icon: <BsShieldLock className="text-[26px] sm:text-[32px]" color={D.primary} />,
                title: "サイトの安全性を即座にチェック",
                desc: "ドメイン登録情報・SSL・特商法・サーバー位置など8項目をAIが自動診断。A〜Eの5段階グレードでわかりやすく表示。",
              },
              {
                icon: <IoSwapHorizontal className="text-[26px] sm:text-[32px]" color={D.green} />,
                title: "より安全な代替サービスが見つかる",
                desc: "同カテゴリのより安全なサービスを提案。「このサイト怪しいけど、代わりにどこ使えば？」がすぐ解決。",
              },
              {
                icon: <IoChatbubbles className="text-[26px] sm:text-[32px]" color={D.warn} />,
                title: "口コミ・評判をみんなで共有",
                desc: "利用者からのレビューを集約。5件以上集まると安全性グレードに反映。みんなの声で安全性を可視化。",
              },
            ].map((v, i) => (
              <div key={i} className={`p-6 sm:p-9 ${i > 0 ? "sm:border-l border-t sm:border-t-0" : ""}`} style={{ borderColor: D.border }}>
                <div className="mb-3 sm:mb-4">{v.icon}</div>
                <h3 className="text-[16px] sm:text-[18px] mb-2 sm:mb-3" style={{ fontWeight: 700, color: D.h, lineHeight: 1.5 }}>{v.title}</h3>
                <p className="text-[14px] sm:text-[15px]" style={{ color: D.body, lineHeight: 1.8 }}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8つのチェック項目 ── */}
      <section style={{ backgroundColor: D.bg, borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-10 sm:py-16">
          <h2 className="text-[18px] sm:text-[24px] text-center mb-2" style={{ fontWeight: 900, color: D.h }}>8つのデータソースで多角的に診断</h2>
          <p className="text-[13px] sm:text-[16px] text-center mb-6 sm:mb-9" style={{ color: D.sub }}>1つの指標に頼らない、包括的なリスク分析</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {[
              { icon: <HiOutlineGlobeAlt className="text-[20px] sm:text-[24px]" />, label: "ドメイン登録情報", sub: "RDAP" },
              { icon: <BsShieldLock className="text-[18px] sm:text-[22px]" />, label: "SSL証明書", sub: "TLS検証" },
              { icon: <HiOutlineDocumentText className="text-[20px] sm:text-[24px]" />, label: "特定商取引法", sub: "サイト解析" },
              { icon: <HiOutlineServer className="text-[20px] sm:text-[24px]" />, label: "サーバー位置情報", sub: "IP解析" },
              { icon: <IoAlertCircle className="text-[20px] sm:text-[24px]" />, label: "HTML脅威スキャン", sub: "サイト解析" },
              { icon: <IoWarning className="text-[20px] sm:text-[24px]" />, label: "国民生活センター", sub: "公的DB" },
              { icon: <HiOutlineCpuChip className="text-[20px] sm:text-[24px]" />, label: "AI Web検索", sub: "AI分析" },
              { icon: <BsPeople className="text-[20px] sm:text-[24px]" />, label: "ユーザーレビュー", sub: "コミュニティ" },
            ].map((c, i) => (
              <div key={i} className="bg-white p-3 sm:p-4 flex items-start gap-2 sm:gap-3" style={{ border: `1px solid ${D.border}` }}>
                <div style={{ color: D.primary, flexShrink: 0, marginTop: 2 }}>{c.icon}</div>
                <div>
                  <div className="text-[12px] sm:text-[14px]" style={{ fontWeight: 700, color: D.t, lineHeight: 1.4 }}>{c.label}</div>
                  <div className="text-[10px] sm:text-[12px] mt-0.5" style={{ color: D.cap }}>{c.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── こんな時に使えます ── */}
      <section className="bg-white" style={{ borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-10 sm:py-16">
          <h2 className="text-[18px] sm:text-[24px] text-center mb-6 sm:mb-9" style={{ fontWeight: 900, color: D.h }}>こんな時に使えます</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
            {[
              { q: "SNS広告で見たショップ、ちゃんとしたサイト？", a: "URLを入力するだけで、運営情報・特商法の有無・ドメインの取得時期を即チェック。" },
              { q: "海外通販サイトが安すぎる。偽物じゃない？", a: "サーバー所在地やブランド偽装パターンをAIが検出。国民生活センターの被害情報とも照合。" },
              { q: "このサービス怪しいけど、代わりに何使えば？", a: "診断結果に同カテゴリのより安全なサービスを表示。安全な乗り換え先が見つかります。" },
              { q: "投資・副業サイトに登録しても大丈夫？", a: "金融庁未登録の業者や投資詐欺パターンをチェック。被害に遭う前にリスクを確認。" },
            ].map((item, i) => (
              <div key={i} className="p-4 sm:p-6" style={{ border: `1px solid ${D.border}` }}>
                <div className="text-[14px] sm:text-[16px] mb-1.5 sm:mb-2" style={{ fontWeight: 700, color: D.t, lineHeight: 1.5 }}>
                  <span style={{ color: D.primary, fontWeight: 900, marginRight: 8 }}>Q.</span>{item.q}
                </div>
                <div className="text-[13px] sm:text-[15px] pl-6 sm:pl-7" style={{ color: D.body, lineHeight: 1.8 }}>→ {item.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ご利用の流れ ── */}
      <section id="howto" style={{ backgroundColor: D.bg, borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-10 sm:py-16">
          <h2 className="text-[18px] sm:text-[24px] text-center mb-6 sm:mb-9" style={{ fontWeight: 900, color: D.h }}>ご利用の流れ</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-0">
            {[
              { step: 1, img: "/img/step1.svg", title: "URLを入力", desc: "気になるサイトのURLをコピーして貼り付けるだけ。サービス名検索にも対応。" },
              { step: 2, img: "/img/step2.svg", title: "AIが自動診断", desc: "8つのデータソースからAIがリスクを自動チェック。約10〜30秒で完了。" },
              { step: 3, img: "/img/step3.svg", title: "結果＆代替サービス", desc: "安全性グレードと詳細レポートに加え、より安全な代替サービスも提案。" },
            ].map((s, i) => (
              <div key={s.step} className="text-center px-4 sm:px-6 relative">
                {i < 2 && (
                  <div className="hidden sm:flex absolute -right-2 top-[35%] w-[30px] h-[30px] rounded-full items-center justify-center z-10" style={{ border: `2px solid ${D.border}`, backgroundColor: D.bg }}>
                    <IoChevronForward size={14} color={D.cap} />
                  </div>
                )}
                <div className="text-[13px] sm:text-[14px] font-bold text-white w-[28px] h-[28px] sm:w-[30px] sm:h-[30px] rounded-full inline-flex items-center justify-center mb-3" style={{ backgroundColor: D.primary }}>{s.step}</div>
                <div className="mx-auto mb-4 w-[160px] h-[112px] sm:w-[200px] sm:h-[140px]">
                  <Image src={s.img} alt={s.title} width={200} height={140} className="w-full h-full" />
                </div>
                <h3 className="text-[16px] sm:text-[18px] mb-2" style={{ fontWeight: 700, color: D.h }}>{s.title}</h3>
                <p className="text-[13px] sm:text-[15px]" style={{ color: D.body, lineHeight: 1.8 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── カテゴリ ── */}
      <section id="category" className="bg-white" style={{ borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-8 sm:py-12">
          <h2 className="text-[18px] sm:text-[24px] mb-4 sm:mb-5" style={{ fontWeight: 900, color: D.h }}>カテゴリから探す</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-4 list-none m-0 p-0" style={{ border: `1px solid ${D.border}` }}>
            {categories.map((cat, ci) => (
              <li key={ci} onClick={() => ks(cat.items[0]?.keyword || cat.label)}
                className="hover:bg-[#F8FBFE] p-2.5 sm:p-3.5 cursor-pointer"
                style={{ borderBottom: `1px solid ${D.borderLight}`, borderRight: `1px solid ${D.borderLight}` }}>
                <div className="flex justify-between items-center">
                  <span className="text-[12px] sm:text-[14px]" style={{ fontWeight: 700, color: D.t }}>{cat.label}</span>
                  <span className="text-[10px] sm:text-[12px]" style={{ color: D.cap }}>{cat.count?.toLocaleString()}件</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── 注意喚起 ── */}
      <section id="alerts" style={{ backgroundColor: D.bg, borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-8 sm:py-12">
          <h2 className="text-[18px] sm:text-[24px] mb-3 sm:mb-4" style={{ fontWeight: 900, color: D.h }}>今月の注意喚起</h2>
          <ul className="bg-white list-none m-0 p-0" style={{ border: `1px solid ${D.border}` }}>
            {alerts.map((a, i) => (
              <li key={i} className="hover:bg-[#F8FBFE] flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3.5 p-3.5 sm:p-5 cursor-pointer" style={{ borderBottom: i < alerts.length-1 ? `1px solid ${D.borderLight}` : "none" }}>
                <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
                  <span className="text-[11px] sm:text-[13px]" style={{ color: D.sub, whiteSpace: "nowrap" }}>{a.date}</span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-white px-2 py-0.5 shrink-0" style={{ backgroundColor: D.danger, borderRadius: 2 }}>{a.tag}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] sm:text-[15px]" style={{ fontWeight: 700, color: D.t }}>{a.title}</div>
                  <div className="text-[12px] sm:text-[14px] mt-1" style={{ color: D.sub, lineHeight: 1.7 }}>{a.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="bg-white" style={{ borderBottom: `1px solid ${D.border}` }}>
        <div className="max-w-[1100px] mx-auto px-4 py-8 sm:py-12">
          <h2 className="text-[18px] sm:text-[24px] mb-4 sm:mb-5" style={{ fontWeight: 900, color: D.h }}>よくある質問</h2>
          <div style={{ border: `1px solid ${D.border}` }}>
            {faqs.slice(0,5).map((f, i) => (
              <div key={i} style={{ borderBottom: i < 4 ? `1px solid ${D.borderLight}` : "none" }}>
                <button onClick={() => setFaqOpen(faqOpen===i ? null : i)} aria-expanded={faqOpen===i}
                  className="hover:bg-[#F8FBFE] w-full flex justify-between items-center p-3.5 sm:p-5 gap-3 text-left"
                  style={{ background: "none", border: "none", cursor: "pointer" }}>
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="shrink-0 inline-flex items-center justify-center w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] rounded-full text-white text-[11px] sm:text-[14px] font-bold" style={{ backgroundColor: D.primary }}>Q</span>
                    <span className="text-[14px] sm:text-[16px]" style={{ fontWeight: 700, color: D.t }}>{f.q}</span>
                  </div>
                  <IoChevronDown className={`transition-transform duration-200 ${faqOpen===i ? "rotate-180" : ""} text-[14px] sm:text-[18px] shrink-0`} color={D.sub} />
                </button>
                {faqOpen===i && (
                  <div className="flex items-start gap-2.5 sm:gap-3 px-3.5 sm:px-5 pb-3.5 sm:pb-4">
                    <span className="shrink-0 inline-flex items-center justify-center w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] rounded-full text-white text-[11px] sm:text-[14px] font-bold mt-0.5" style={{ backgroundColor: D.danger }}>A</span>
                    <p className="text-[13px] sm:text-[15px]" style={{ color: D.body, lineHeight: 1.8 }}>{f.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ position: "relative", overflow: "hidden" }}>
        <Image src="/img/hero-bg.jpg" alt="" fill style={{ objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(21,121,192,0.88)" }} />
        <div className="max-w-[660px] mx-auto px-4 py-10 sm:py-16 text-center relative z-10">
          <p className="text-[20px] sm:text-[28px] mb-2 sm:mb-3" style={{ fontWeight: 900, color: D.surface }}>怪しいと思ったら、<br className="sm:hidden" />まず調べてみましょう。</p>
          <p className="text-[14px] sm:text-[16px] mb-6 sm:mb-7" style={{ color: "rgba(255,255,255,0.85)" }}>URLを入力するだけ。無料・登録不要で今すぐ診断できます。</p>
          <button onClick={() => { window.scrollTo({top:0,behavior:"smooth"}); setTimeout(() => inputRef.current?.focus(), 500); }}
            className="text-[14px] sm:text-[16px] px-8 sm:px-10 py-3.5 sm:py-4"
            style={{ backgroundColor: D.surface, color: D.primary, border: "none", borderRadius: 30, fontWeight: 700, cursor: "pointer" }}>
            URLを入力して診断する
          </button>
          <p className="text-[11px] sm:text-[13px] mt-3 sm:mt-4" style={{ color: "rgba(255,255,255,0.7)" }}>無料・登録不要 ｜ 個人情報の収集なし ｜ 1日3回まで</p>
        </div>
      </section>

      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.slice(0,5).map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
    </div>
  );
}
