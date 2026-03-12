"use client";
import type { ReactNode } from "react";

interface SectionProps {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  noPad?: boolean;
}

export default function Section({ title, children, action, noPad }: SectionProps) {
  return (
    <div className="card overflow-hidden">
      {title && (
        <div className="flex justify-between items-center px-4 sm:px-5 py-3 border-b border-slate-200 bg-slate-50">
          <h2 className="text-[11px] sm:text-xs font-bold text-heading uppercase tracking-wider m-0">{title}</h2>
          {action}
        </div>
      )}
      <div className={noPad ? "" : "p-4 sm:p-5"}>{children}</div>
    </div>
  );
}
