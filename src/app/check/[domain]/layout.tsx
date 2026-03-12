import type { Metadata } from "next";

const SITE_URL = "https://riskscanner.jp";

interface Props {
  params: Promise<{ domain: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain } = await params;
  const d = decodeURIComponent(domain);
  const title = `${d} の安全性チェック`;
  const description = `${d} の安全性をドメイン情報・SSL証明書・特定商取引法・サーバー情報・Web評判・ユーザーレビューなど8つの観点から総合的に診断した結果です。`;
  const url = `${SITE_URL}/check/${domain}`;
  const ogImage = `${SITE_URL}/og-image.png`;

  return {
    title,
    description,
    openGraph: {
      type: "article",
      title: `${title} | RISK SCANNER`,
      description,
      url,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | RISK SCANNER`,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: url,
    },
  };
}

export default function CheckLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
