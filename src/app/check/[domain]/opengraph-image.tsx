import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "RISK SCANNER - サイト安全性チェック結果";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ domain: string }> }) {
  const { domain: rawDomain } = await params;
  const domain = decodeURIComponent(rawDomain);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          fontFamily: "sans-serif",
        }}
      >
        {/* ロゴ */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            marginBottom: "48px",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span style={{ fontSize: "36px", fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>
            RISK SCANNER
          </span>
        </div>

        {/* ドメイン名 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "rgba(255,255,255,0.08)",
            border: "2px solid rgba(255,255,255,0.15)",
            borderRadius: "16px",
            padding: "20px 48px",
            marginBottom: "36px",
          }}
        >
          <span style={{ fontSize: "44px", fontWeight: 900, color: "#fff", letterSpacing: "-0.01em" }}>
            {domain.length > 30 ? domain.slice(0, 30) + "…" : domain}
          </span>
        </div>

        {/* サブテキスト */}
        <span style={{ fontSize: "22px", color: "#94a3b8", fontWeight: 600 }}>
          サイトの安全性チェック結果を見る →
        </span>

        {/* フッター */}
        <span style={{ position: "absolute", bottom: "32px", fontSize: "16px", color: "#475569", fontWeight: 600 }}>
          riskscanner.jp
        </span>
      </div>
    ),
    { ...size },
  );
}
