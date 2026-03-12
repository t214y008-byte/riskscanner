import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "お問い合わせ",
  description: "RISK SCANNERへのお問い合わせページです。ご意見・ご要望をお寄せください。",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
