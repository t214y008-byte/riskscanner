import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = "https://riskscanner.jp";
const SITE_NAME = "RISK SCANNER";
const SITE_DESC = "URLを入力するだけでサイトの安全性を確認できます。ドメイン実データ・国民生活センター情報・ユーザーの声・AI分析を組み合わせた日本向けのサイトリスクチェッカーです。";

const OG_IMAGE = `${SITE_URL}/og-image.png`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - サイト安全性チェッカー | 無料でURLの安全性を診断`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESC,
  keywords: ["サイト安全性チェック", "詐欺サイト判定", "フィッシング対策", "URL診断", "リスクチェッカー", "安全性診断"],
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: SITE_NAME,
    title: `${SITE_NAME} - サイト安全性チェッカー`,
    description: SITE_DESC,
    url: SITE_URL,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: `${SITE_NAME} - サイト安全性チェッカー` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} - サイト安全性チェッカー`,
    description: SITE_DESC,
    images: [OG_IMAGE],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  manifest: "/manifest.json",
  other: { "theme-color": "#1579C0" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})})}` }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description: SITE_DESC,
          potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/check/{domain}` }, "query-input": "required name=domain" },
          publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
        }) }} />
      </body>
    </html>
  );
}
