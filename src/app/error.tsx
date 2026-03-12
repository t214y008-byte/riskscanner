"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col items-center justify-center p-6">
      <p className="text-5xl font-bold text-slate-200 mb-4">500</p>
      <h1 className="text-lg font-bold text-slate-800 mb-2">エラーが発生しました</h1>
      <p className="text-sm text-slate-500 mb-6 text-center max-w-sm">
        申し訳ありません。一時的な問題が発生しています。しばらくしてから再度お試しください。
      </p>
      <button
        onClick={reset}
        className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 text-sm font-bold cursor-pointer border-none transition-colors"
      >
        再試行
      </button>
    </div>
  );
}
