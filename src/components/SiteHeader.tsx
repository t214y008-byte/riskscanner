"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { IoShieldCheckmark, IoSearch } from "react-icons/io5";
import { D } from "@/lib/constants";
import { looksLikeDomain } from "@/lib/domain";

export default function SiteHeader({ showSearch, defaultDomain }: { showSearch?: boolean; defaultDomain?: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSearch() {
    const val = inputRef.current?.value?.trim();
    if (!val) return;
    const cleaned = val.replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim().toLowerCase();
    if (looksLikeDomain(cleaned)) {
      router.push(`/check/${encodeURIComponent(cleaned)}`);
    } else {
      router.push(`/search?q=${encodeURIComponent(val)}`);
    }
  }

  return (
    <header className="bg-white sticky top-0 z-50" style={{ borderBottom: `3px solid ${D.primary}` }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[52px] sm:h-[56px] flex items-center gap-4">
        <Link href="/" className="no-underline flex items-center gap-2 flex-shrink-0">
          <IoShieldCheckmark size={22} color={D.primary} />
          <span className="text-[16px] sm:text-[18px]" style={{ fontWeight: 900, color: D.h, letterSpacing: "-0.5px" }}>
            RISK SCANNER
          </span>
        </Link>
        {showSearch && (
          <form onSubmit={e => { e.preventDefault(); handleSearch(); }} className="flex-1 flex max-w-md overflow-hidden rounded-lg" style={{ border: `2px solid ${D.primary}` }}>
            <label htmlFor="header-search" className="sr-only">サイト名またはURLで検索</label>
            <input id="header-search" ref={inputRef} defaultValue={defaultDomain}
              placeholder="サイト名・URLで検索…"
              className="flex-1 bg-transparent border-none px-3 sm:px-4 py-2 text-[14px] sm:text-[15px] outline-none min-w-0 font-sans font-bold placeholder:font-normal"
              style={{ color: D.t }} />
            <button type="submit"
              className="px-4 border-none cursor-pointer flex items-center"
              style={{ backgroundColor: D.primary, color: D.surface }}
              aria-label="検索">
              <IoSearch size={16} />
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
