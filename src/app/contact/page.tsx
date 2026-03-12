"use client";
import { useState } from "react";
import { C } from "@/lib/constants";
import StaticLayout, { P } from "@/components/StaticLayout";

export default function ContactPage() {
  const [form, setForm] = useState({ type: "", body: "", email: "" });
  const [sent, setSent] = useState(false);

  function handleSubmit() {
    if (!form.type || !form.body) return;
    setSent(true);
  }

  return (
    <StaticLayout title="お問い合わせ">
      {sent ? (
        <div style={{ background: C.safeLight, border: "1px solid #a8d5b5", borderRadius: 8, padding: "24px", textAlign: "center" }}>
          <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: C.safe }}>送信しました</p>
          <p style={{ margin: 0, fontSize: 13, color: C.sub, lineHeight: 1.7 }}>お問い合わせありがとうございます。<br />内容を確認のうえ、必要に応じてご連絡いたします。</p>
        </div>
      ) : (
        <>
          <P>バグ報告・判定結果の誤り・不正レビューの通報・その他ご意見はこちらからお送りください。</P>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginBottom: 5 }}>お問い合わせ種別 <span style={{ color: C.danger }}>*</span></label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["バグ・不具合報告", "判定結果の誤り", "不正レビューの通報", "機能のご要望", "その他"].map(t => (
                  <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                    style={{ background: form.type === t ? C.accentLight : C.bg, border: `1px solid ${form.type === t ? C.accent : C.border}`, color: form.type === t ? C.accent : C.sub, borderRadius: 5, padding: "6px 14px", fontSize: 12, fontWeight: form.type === t ? 600 : 400, cursor: "pointer" }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginBottom: 5 }}>内容 <span style={{ color: C.danger }}>*</span></label>
              <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                placeholder="詳細をご記入ください（対象URL・発生状況など）"
                style={{ width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 13, resize: "vertical", minHeight: 120, outline: "none", background: C.bg, fontFamily: "inherit", lineHeight: 1.7, boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.sub, marginBottom: 5 }}>メールアドレス（任意・返信が必要な場合）</label>
              <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                type="email" placeholder="example@email.com"
                style={{ width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 13, outline: "none", background: C.bg, fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p style={{ margin: 0, fontSize: 11, color: C.muted }}>※ 個別返信をお約束するものではありません。</p>
              <button onClick={handleSubmit} disabled={!form.type || !form.body}
                style={{ background: form.type && form.body ? C.accent : "#ccc", border: "none", color: "#fff", borderRadius: 6, padding: "10px 28px", fontSize: 13, fontWeight: 700, cursor: form.type && form.body ? "pointer" : "default" }}>
                送信する
              </button>
            </div>
          </div>

          <div style={{ marginTop: 32, padding: "16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6 }}>
            <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 600, color: C.sub }}>緊急の相談はこちら</p>
            <p style={{ margin: 0, fontSize: 12, color: C.sub, lineHeight: 1.8 }}>
              インターネット詐欺の被害相談: <strong>消費者ホットライン 188</strong><br />
              警察への相談: <strong>#9110</strong>
            </p>
          </div>
        </>
      )}
    </StaticLayout>
  );
}
