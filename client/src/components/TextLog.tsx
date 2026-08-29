import React from "react";
import { Card } from "@/components/ui/card";
import type { DiagnosticsPayload } from "@/lib/omnisight";

export interface TextLogProps {
  diagnosticsData?: DiagnosticsPayload;
  headline: string;
  severity: "info" | "warning" | "error" | "critical";
}

export function TextLog({ diagnosticsData, headline, severity }: TextLogProps) {
  const severityClass = {
    info: "border-sky-300",
    warning: "border-amber-300",
    error: "border-rose-400",
    critical: "border-fuchsia-400",
  }[severity];

  const lines = diagnosticsData
    ? [
        `[${diagnosticsData.logLevel}] ${diagnosticsData.component}`,
        diagnosticsData.message,
        ...(diagnosticsData.stackTrace ? diagnosticsData.stackTrace.split("\n") : []),
      ]
    : ["Waiting for diagnostics output..."];

  return (
    <Card data-renderer="TextLog" className={`border-2 ${severityClass} overflow-hidden bg-slate-950 text-slate-100 shadow-sm`}>
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-pink-300">TextLog / diagnostics</p>
          <h3 className="mt-1 text-sm font-semibold text-white">{headline}</h3>
        </div>
        <span className="rounded border border-white/15 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-pink-200">
          {severity}
        </span>
      </div>

      <div className="space-y-2 px-4 py-4 font-mono text-xs leading-5">
        {lines.map((line, index) => (
          <div key={`${line}-${index}`} className="flex gap-3">
            <span className="select-none text-slate-600">{String(index + 1).padStart(2, "0")}</span>
            <span className={index === 0 ? "text-pink-300" : "text-slate-300"}>{line}</span>
          </div>
        ))}
      </div>

      {diagnosticsData && (
        <div className="grid grid-cols-2 gap-2 border-t border-white/10 px-4 py-3 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
          <span>log_id: {diagnosticsData.logId}</span>
          <span className="text-right">context: {Object.keys(diagnosticsData.context ?? {}).length} fields</span>
        </div>
      )}
    </Card>
  );
}
