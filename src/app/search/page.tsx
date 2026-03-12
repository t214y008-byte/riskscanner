"use client";
import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, ArrowRight, Loader2, Globe } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

interface Suggestion {
  domain: string;
  name: string;
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSuggestions = useCallback(async () => {
    if (!query) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/keyword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();

      if (data.type === "domain") {
        router.replace(`/check/${encodeURIComponent(data.domain)}`);
        return;
      }

      if (!res.ok) {
        setError(data.error || "検索に失敗しました");
        return;
      }

      setSuggestions(data.suggestions || []);
    } catch {
      setError("検索に失敗しました。もう一度お試しください。");
    } finally {
      setLoading(false);
    }
  }, [query, router]);

  useEffect(() => { fetchSuggestions(); }, [fetchSuggestions]);

  return (
    <>
      {/* 検索ヘッダー */}
      <div className="card p-5 sm:p-6 mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Search className="w-[18px] h-[18px] text-blue-600" />
          </div>
          <h1 className="text-base sm:text-lg font-bold text-heading">
            「{query}」の検索結果
          </h1>
        </div>
        <p className="text-xs text-muted ml-12">
          過去に診断されたサイトから関連する結果を表示しています。
        </p>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20 gap-3">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
          <span className="text-sm text-muted">関連サイトを検索中…</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-5 text-center">
          <p className="text-sm text-red-600 font-semibold">{error}</p>
        </div>
      )}

      {!loading && !error && suggestions.length === 0 && (
        <div className="card p-8 sm:p-10 text-center">
          <Search className="w-8 h-8 text-slate-200 mx-auto mb-3" />
          <p className="text-sm text-body font-semibold mb-1">関連サイトが見つかりませんでした</p>
          <p className="text-xs text-muted mb-5">URLを直接入力して診断してみてください</p>
          <button
            onClick={() => router.push("/")}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-5 py-2.5 text-sm font-bold cursor-pointer border-none transition-colors"
          >
            トップページへ
          </button>
        </div>
      )}

      {!loading && suggestions.length > 0 && (
        <>
          <p className="text-xs text-muted mb-3 font-semibold">
            {suggestions.length}件のサイトが見つかりました
          </p>
          <div className="space-y-2.5">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => router.push(`/check/${encodeURIComponent(s.domain)}`)}
                className="w-full card p-4 sm:p-5 flex items-center gap-4 cursor-pointer bg-white hover:border-blue-300 hover:shadow-sm transition-all text-left group"
              >
                <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://www.google.com/s2/favicons?domain=${s.domain}&sz=64`}
                    alt="" width={28} height={28}
                    className="rounded"
                    onError={(e) => {
                      const el = e.target as HTMLImageElement;
                      el.style.display = "none";
                      el.parentElement!.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-heading truncate">{s.name}</p>
                  <p className="text-xs text-muted truncate mt-0.5">{s.domain}</p>
                </div>
                <div className="flex items-center gap-1.5 text-blue-600 flex-shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                  <span className="text-xs font-semibold">診断する</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {!loading && (
        <div className="mt-8 card p-5">
          <div className="flex items-start gap-3">
            <Globe className="w-4 h-4 text-muted mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-bold text-label mb-1">お探しのサイトが見つからない場合</p>
              <p className="text-xs text-muted leading-relaxed">
                トップページからURLまたはドメインを直接入力して診断できます。
                例: <code className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[11px]">example.com</code>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function SearchPage() {
  return (
    <div className="bg-page min-h-screen font-sans flex flex-col">
      <SiteHeader showSearch />
      <main className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14 w-full">
        <Suspense fallback={
          <div className="flex items-center justify-center py-20 gap-3">
            <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
            <span className="text-sm text-muted">読み込み中…</span>
          </div>
        }>
          <SearchContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
