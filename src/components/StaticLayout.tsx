"use client";
import Link from "next/link";
import SiteFooter from "./SiteFooter";
import type { ReactNode } from "react";

export default function StaticLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-page font-sans flex flex-col">
      <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <Link href="/" className="flex items-baseline gap-1.5 no-underline">
            <span className="font-bold text-base text-blue-600 tracking-tight">RISK</span>
            <span className="text-base text-muted">SCANNER</span>
          </Link>
          <span className="text-xs text-muted">/ {title}</span>
        </div>
      </header>
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full">
        <div className="card p-6 sm:p-10">
          <h1 className="text-xl sm:text-2xl font-extrabold text-heading tracking-tight pb-5 mb-6 border-b border-slate-200">{title}</h1>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function H({ children }: { children: ReactNode }) {
  return <h2 className="text-sm sm:text-base font-bold text-heading mt-8 mb-2">{children}</h2>;
}
export function P({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <p className="text-sm text-body leading-loose mb-3" style={style}>{children}</p>;
}
export function Ul({ items }: { items: string[] }) {
  return (
    <ul className="mb-3 pl-5 space-y-1">
      {items.map((t, i) => (
        <li key={i} className="text-sm text-body leading-loose">{t}</li>
      ))}
    </ul>
  );
}
