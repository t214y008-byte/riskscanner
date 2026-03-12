import type { Metadata } from "next";
import { C } from "@/lib/constants";
import StaticLayout, { P } from "@/components/StaticLayout";

export const metadata: Metadata = {
  title: "特定商取引法に基づく表記",
  description: "RISK SCANNERの特定商取引法に基づく表記です。",
};

export default function TokushoPage() {
  const rows = [
    ["販売事業者名", "（公開準備中）"],
    ["運営責任者", "（公開準備中）"],
    ["所在地", "（公開準備中）"],
    ["電話番号", "お問い合わせフォームよりご連絡ください"],
    ["メールアドレス", "お問い合わせフォームよりご連絡ください"],
    ["サービス内容", "Webサイトの安全性チェックサービス（RISK SCANNER）"],
    ["提供方法", "インターネットを通じたWebサービスの提供"],
    ["利用料金", "無料（基本機能）"],
    ["支払方法", "現在有料プランなし"],
    ["返品・キャンセル", "デジタルコンテンツの性質上、返品・キャンセルは承っておりません"],
    ["動作環境", "最新版のChrome / Firefox / Safari / Edge"],
  ];

  return (
    <StaticLayout title="特定商取引法に基づく表記">
      <P>特定商取引法第11条に基づき、以下の事項を表記します。</P>
      <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden", marginBottom: 20 }}>
        {rows.map(([label, val], i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "160px 1fr", borderBottom: i < rows.length - 1 ? `1px solid ${C.borderLight}` : "none" }}>
            <div style={{ padding: "12px 16px", background: C.bg, fontSize: 12, fontWeight: 600, color: C.sub, borderRight: `1px solid ${C.border}` }}>{label}</div>
            <div style={{ padding: "12px 16px", fontSize: 13, color: val.includes("準備中") ? "#d97706" : C.text, lineHeight: 1.6 }}>{val}</div>
          </div>
        ))}
      </div>
      <div style={{ background: C.warnLight, border: "1px solid #fde68a", borderRadius: 6, padding: "12px 16px" }}>
        <p style={{ margin: 0, fontSize: 12, color: C.warn, lineHeight: 1.7 }}>
          ※ 事業者情報は正式公開前に更新予定です。現在はベータ版として無料提供しています。
        </p>
      </div>
    </StaticLayout>
  );
}
