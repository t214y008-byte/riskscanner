"use client";
import SrcBadge from "./SrcBadge";

interface DataRowProps {
  label: string;
  value: string | null | undefined;
  color?: string;
  src: string;
  mono?: boolean;
  last?: boolean;
}

export default function DataRow({ label, value, color, src, mono, last }: DataRowProps) {
  const empty = value === null || value === undefined || value === "" || value === "不明";
  return (
    <div className={`flex justify-between items-center gap-3 py-2.5 ${last ? "" : "border-b border-slate-200"}`}>
      <span className="text-[13px] text-body min-w-[100px] flex-shrink-0 leading-snug">{label}</span>
      <div className="flex items-center gap-1.5 justify-end flex-1 min-w-0">
        <span
          className={`text-[13px] text-right break-all leading-snug ${mono ? "font-mono" : ""} ${empty ? "text-muted font-normal" : "font-medium"}`}
          style={empty ? {} : { color: color || "var(--color-heading)" }}
        >
          {empty ? "—" : value}
        </span>
        {!empty && <SrcBadge src={src} />}
      </div>
    </div>
  );
}
