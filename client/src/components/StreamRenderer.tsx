import React from "react";
import { VideoCanvas } from "@/components/VideoCanvas";
import { RechartsLine } from "@/components/RechartsLine";
import { TextLog } from "@/components/TextLog";
import {
  DiagnosticsPayload,
  StandardEvent,
  TelemetryPayload,
  VisionPayload,
  getPayload,
  getTelemetryHistory,
} from "@/lib/omnisight";

export interface StreamRendererProps {
  event: StandardEvent;
  history?: StandardEvent[];
}

export function StreamRenderer({ event, history = [] }: StreamRendererProps) {
  switch (event.source_type) {
    case "vision":
      return (
        <VideoCanvas
          frameData={getPayload<VisionPayload>(event)}
          headline={event.headline}
          severity={event.severity}
        />
      );
    case "telemetry":
      return (
        <RechartsLine
          telemetryData={getPayload<TelemetryPayload>(event)}
          headline={event.headline}
          severity={event.severity}
          historicalData={getTelemetryHistory(history)}
        />
      );
    case "diagnostics":
      return (
        <TextLog
          diagnosticsData={getPayload<DiagnosticsPayload>(event)}
          headline={event.headline}
          severity={event.severity}
        />
      );
    default:
      return (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 font-mono text-xs text-slate-500">
          No renderer registered for this source_type.
        </div>
      );
  }
}
