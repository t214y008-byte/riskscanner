"use client";
import { useState } from "react";
import type { AiResult, RdapData, ServerData } from "@/lib/scoring";
import type { SSLInfo } from "@/lib/ssl-check";
import DataRow from "@/components/ui/DataRow";
import Section from "@/components/ui/Section";
import SrcBadge from "@/components/ui/SrcBadge";
import { HelpCircle, X } from "lucide-react";

interface OperatorTabProps {
  aiResult: AiResult;
  rdap: RdapData | null;
  server: ServerData | null;
  sslInfo?: SSLInfo | null;
}

const SSL_TYPE_LABEL: Record<string, string> = {
  ev: "EV（Extended Validation）",
  ov: "OV（Organization Validation）",
  dv: "DV（Domain Validation）",
  invalid: "無効",
};

export default function OperatorTab({ aiResult, rdap, server, sslInfo }: OperatorTabProps) {
  const [showLegend, setShowLegend] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end">
        <button
          onClick={() => setShowLegend(true)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-muted hover:text-blue-600 bg-transparent border-none cursor-pointer p-0 transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          情報源バッジの見方
        </button>
      </div>

      {/* 情報源バッジ凡例ポップアップ */}
      {showLegend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="legend-title" onClick={() => setShowLegend(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-white rounded-xl max-w-sm w-full shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <h3 id="legend-title" className="text-sm font-black text-heading">情報源バッジの見方</h3>
              <button onClick={() => setShowLegend(false)} className="text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-4 space-y-3">
              {[
                { src: "rdap", desc: "公式レジストリ（RDAP）から取得した実データ" },
                { src: "server", desc: "IPアドレスから取得したサーバー情報" },
                { src: "ssl", desc: "TLS接続で実際に検証したSSL証明書情報" },
                { src: "site", desc: "サイト内のHTMLから直接確認した情報" },
                { src: "web", desc: "Web検索で確認した公開情報" },
                { src: "ai", desc: "AIによる推測。不正確な場合があります" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <SrcBadge src={item.src} tiny />
                  <span className="text-[12px] text-body">{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Section title="運営会社">
        <DataRow label="会社名" value={aiResult.operator?.company_name} src={aiResult.operator?.company_source || "ai"} />
        <DataRow label="所在地" value={aiResult.operator?.address} src={aiResult.operator?.address_source || "ai"} />
        <DataRow label="上場区分" value={aiResult.operator?.is_listed_exchange} src="web" />
        <DataRow label="設立" value={aiResult.operator?.founded} src="web" />
        <DataRow label="特商法URL" value={aiResult.operator?.tokushoho_url} src="site" mono last />
      </Section>
      <div className="flex flex-col gap-3">
        <Section title="ドメイン実データ" action={<SrcBadge src="rdap" tiny />}>
          {!rdap ? (
            <p className="text-xs text-muted py-1">取得できませんでした</p>
          ) : (
            <>
              <DataRow label="登録日" value={rdap.registered} src="rdap" />
              <DataRow label="運営年数" value={`${rdap.ageYears}年（${rdap.ageDays}日）`} src="rdap" />
              <DataRow label="レジストラ" value={rdap.registrar} src="rdap" />
              <DataRow label="TLD" value={`.${rdap.tld}`} src="rdap" mono last />
            </>
          )}
        </Section>
        <Section title="サーバー位置情報" action={<SrcBadge src="server" tiny />}>
          {!server ? (
            <p className="text-xs text-muted py-1">取得できませんでした</p>
          ) : (
            <>
              <DataRow label="国" value={server.country} src="server" />
              <DataRow label="地域・都市" value={`${server.region}・${server.city}`} src="server" />
              <DataRow label="ISP" value={server.isp} src="server" />
              <DataRow label="組織" value={server.org} src="server" last />
            </>
          )}
        </Section>
        <Section title="SSL証明書" action={<SrcBadge src="ssl" tiny />}>
          {!sslInfo ? (
            <p className="text-xs text-muted py-1">取得できませんでした</p>
          ) : (
            <>
              <DataRow label="状態" value={sslInfo.valid ? "有効" : "無効"} src="ssl" />
              <DataRow label="種別" value={SSL_TYPE_LABEL[sslInfo.type] || sslInfo.type} src="ssl" />
              <DataRow label="発行者" value={sslInfo.issuer || "不明"} src="ssl" />
              {sslInfo.expires && (
                <DataRow label="有効期限" value={`${new Date(sslInfo.expires).toLocaleDateString("ja-JP")}（残り${sslInfo.daysUntilExpiry}日）`} src="ssl" />
              )}
              {sslInfo.protocol && (
                <DataRow label="プロトコル" value={sslInfo.protocol} src="ssl" last />
              )}
            </>
          )}
        </Section>
      </div>
      </div>
    </div>
  );
}
