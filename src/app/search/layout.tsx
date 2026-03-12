import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "検索結果",
  description: "RISK SCANNERで過去に診断されたサイトから、キーワードに関連する結果を表示します。",
  robots: { index: false, follow: true },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
