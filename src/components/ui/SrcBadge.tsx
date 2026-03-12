"use client";
import { SRC_CFG } from "@/lib/constants";

export default function SrcBadge({ src, tiny }: { src: string; tiny?: boolean }) {
  const s = SRC_CFG[src] || SRC_CFG.ai;
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap flex-shrink-0 rounded-md ${tiny ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"} ${src === "ai" ? "cursor-help" : ""}`}
      style={{ color: s.color, background: s.light, border: `1px solid ${s.color}20` }}
      title={src === "ai" ? "AIによる推測のため不正確な場合があります" : ""}
    >
      <span className={tiny ? "text-[6px]" : "text-[7px]"}>●</span>{s.label}
    </span>
  );
}
