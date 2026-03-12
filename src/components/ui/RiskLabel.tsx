"use client";
import { RISK_CFG, C } from "@/lib/constants";

export default function RiskLabel({ risk, size }: { risk: string; size?: "lg" | "sm" }) {
  const r = RISK_CFG[risk as keyof typeof RISK_CFG] || { color: C.muted, light: "#f8fafc", border: C.border, label: "不明", icon: "○" };
  const sizeClass = size === "lg" ? "text-sm px-4 py-2" : size === "sm" ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1";
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold rounded-lg ${sizeClass}`}
      style={{ color: r.color, background: r.light, border: `1px solid ${r.border}` }}
    >
      {r.icon} {r.label}
    </span>
  );
}
