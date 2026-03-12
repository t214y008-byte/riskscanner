"use client";
import { useState, useRef, useEffect } from "react";
import { HelpCircle, X } from "lucide-react";

interface InfoTipProps {
  text: string;
  /** アイコンサイズ（デフォルト 14px） */
  size?: number;
}

/** クリックで開くミニポップアップ（モバイル対応） */
export default function InfoTip({ text, size = 14 }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <span className="relative inline-flex items-center" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="bg-transparent border-none cursor-pointer p-0 text-slate-500 hover:text-blue-500 transition-colors inline-flex items-center"
        aria-label="補足情報"
      >
        <HelpCircle style={{ width: size, height: size }} />
      </button>
      {open && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-slate-800 text-white rounded-lg px-3.5 py-2.5 shadow-lg animate-fade-in-up">
          <div className="flex items-start gap-2">
            <p className="text-[11px] leading-relaxed flex-1">{text}</p>
            <button onClick={() => setOpen(false)} className="bg-transparent border-none cursor-pointer p-0 text-slate-400 hover:text-white flex-shrink-0">
              <X style={{ width: 12, height: 12 }} />
            </button>
          </div>
          {/* 吹き出し矢印 */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-slate-800" />
        </div>
      )}
    </span>
  );
}
