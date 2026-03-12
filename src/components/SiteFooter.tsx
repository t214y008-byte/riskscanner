"use client";
import Link from "next/link";
import { categories } from "@/content/top-page";

export default function SiteFooter() {
  return (
    <footer className="bg-[#1a1a2e] px-4 sm:px-6 pt-10 pb-8 mt-auto">
      <div className="max-w-6xl mx-auto">
        {/* カテゴリリンク */}
        <div className="mb-8 pb-8 border-b border-[#2a2a3e]">
          <p className="text-[11px] font-bold text-[#737373] uppercase tracking-widest mb-3">カテゴリ</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 list-none m-0 p-0">
            {categories.map((cat, i) => (
              <li key={i}>
                <span className="text-[12px] text-[#999] hover:text-white cursor-pointer transition-colors">
                  {cat.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-8 mb-8">
          <div>
            <Link href="/" className="flex items-baseline gap-1.5 no-underline mb-2">
              <span className="font-bold text-[14px] text-white">RISK</span>
              <span className="text-[14px] text-[#999]">SCANNER</span>
            </Link>
            <p className="text-[12px] text-[#737373] leading-[1.6] max-w-xs">
              URLを入力するだけでサイトの安全性をチェック。<br />無料・会員登録不要の日本向けリスクチェッカー。
            </p>
          </div>
          <nav className="flex gap-10 sm:gap-16" aria-label="フッターナビゲーション">
            <div>
              <p className="text-[11px] font-bold text-[#737373] uppercase tracking-widest mb-3">サービス</p>
              <ul className="flex flex-col gap-2 list-none m-0 p-0">
                <li><Link href="/disclaimer" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">免責事項</Link></li>
                <li><Link href="/contact" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">お問い合わせ</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#737373] uppercase tracking-widest mb-3">法的情報</p>
              <ul className="flex flex-col gap-2 list-none m-0 p-0">
                <li><Link href="/privacy" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">プライバシーポリシー</Link></li>
                <li><Link href="/tokusho" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">特商法に基づく表記</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#737373] uppercase tracking-widest mb-3">運営</p>
              <ul className="flex flex-col gap-2 list-none m-0 p-0">
                <li><Link href="/tokusho" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">運営会社</Link></li>
                <li><Link href="/contact" className="text-[12px] text-[#999] hover:text-white no-underline transition-colors">利用規約</Link></li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="border-t border-[#2a2a3e] pt-4">
          <p className="text-[11px] text-[#737373]">© 2026 RISK SCANNER. AIによる参考情報であり、安全性を保証するものではありません。</p>
        </div>
      </div>
    </footer>
  );
}
