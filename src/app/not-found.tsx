import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";

export const metadata: Metadata = {
  title: "ページが見つかりません",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col items-center justify-center p-6">
      <p className="text-6xl font-bold text-slate-200 mb-4">404</p>
      <h1 className="text-lg font-bold text-slate-800 mb-2">ページが見つかりません</h1>
      <p className="text-sm text-slate-500 mb-6 text-center max-w-sm">
        お探しのページは存在しないか、URLが変更された可能性があります。
      </p>
      <Link
        href="/"
        className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 text-sm font-bold no-underline inline-flex items-center gap-2 transition-colors"
      >
        <Search className="w-4 h-4" /> トップページで診断する
      </Link>
    </div>
  );
}
