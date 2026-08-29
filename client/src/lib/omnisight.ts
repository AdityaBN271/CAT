export type SourceType = "vision" | "telemetry" | "diagnostics";
export type EventSeverity = "info" | "warning" | "error" | "critical";

export interface StandardEvent {
  event_id: string;
  timestamp: number;
  source_type: SourceType;
  severity: EventSeverity;
  headline: string;
  payload: Record<string, unknown>;
}

export interface VisionPayload {
  frameId: string;
  frameNumber: number;
  detections: Array<{
    objectClass: string;
    confidence: number;
    boundingBox: { x: number; y: number; width: number; height: number };
  }>;
  processingTimeMs: number;
  frameWidth: number;
  frameHeight: number;
}

export interface TelemetryPayload {
  sensorId: string;
  readings: Array<{ metric: string; value: number; unit: string; timestamp: number }>;
  aggregatedStats: { min: number; max: number; avg: number };
}

export interface DiagnosticsPayload {
  logId: string;
  logLevel: "DEBUG" | "INFO" | "WARN" | "ERROR";
  component: string;
  message: string;
  stackTrace?: string;
  context: Record<string, unknown>;
  timestamp: number;
}

export type WebSocketInboundMessage =
  | { type: "welcome"; clientId: string; timestamp: number }
  | { type: "subscribed" | "unsubscribed"; sourceType: string; timestamp: number }
  | { type: "pong"; timestamp: number }
  | { type: "info" | "error"; message: string }
  | { type: "event"; data: StandardEvent };

export const STREAM_TYPES: SourceType[] = ["vision", "telemetry", "diagnostics"];
export const STREAM_META: Record<SourceType, { label: string; description: string }> = {
  vision: { label: "Vision", description: "Frame inspection and object detection" },
  telemetry: { label: "Telemetry", description: "Sensor readings and trend lines" },
  diagnostics: { label: "Diagnostics", description: "System logs and service health" },
};
export const EVENT_SCHEMA_FIELDS = ["event_id", "timestamp", "source_type", "severity", "headline", "payload"] as const;
export const MAX_FEED_EVENTS = 60;
export const BUFFER_WINDOW_SECONDS = 10;
export const API_PATHS = { bufferExport: "/api/buffer/export" } as const;
export const STREAM_RENDERER_TYPES: Record<SourceType, string> = {
  vision: "VideoCanvas",
  telemetry: "RechartsLine",
  diagnostics: "TextLog",
};

export function isStandardEvent(value: unknown): value is StandardEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Partial<StandardEvent>;
  return (
    typeof event.event_id === "string" &&
    typeof event.timestamp === "number" &&
    (event.source_type === "vision" || event.source_type === "telemetry" || event.source_type === "diagnostics") &&
    (event.severity === "info" || event.severity === "warning" || event.severity === "error" || event.severity === "critical") &&
    typeof event.headline === "string" &&
    typeof event.payload === "object" &&
    event.payload !== null
  );
}

export function normalizeEvent(value: unknown): StandardEvent | null {
  return isStandardEvent(value) ? value : null;
}

export function getWebSocketUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/omnisight`;
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function formatValue(value: unknown): string {
  if (typeof value === "number") return value.toFixed(2);
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "—";
  return JSON.stringify(value);
}

export function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "Unable to serialize payload";
  }
}

export function severityClasses(severity: EventSeverity): string {
  return {
    info: "border-sky-300 bg-sky-50/70 text-sky-700",
    warning: "border-amber-300 bg-amber-50/70 text-amber-700",
    error: "border-rose-300 bg-rose-50/70 text-rose-700",
    critical: "border-fuchsia-400 bg-fuchsia-50/80 text-fuchsia-800",
  }[severity];
}

export function sourceClasses(sourceType: SourceType): string {
  return {
    vision: "border-cyan-200 bg-cyan-100 text-cyan-800",
    telemetry: "border-sky-200 bg-sky-100 text-sky-800",
    diagnostics: "border-pink-200 bg-pink-100 text-pink-800",
  }[sourceType];
}

export function getSeverityLabel(severity: EventSeverity): string {
  return severity === "critical" ? "CRIT" : severity.toUpperCase();
}

export function getSourceLabel(sourceType: SourceType): string {
  return STREAM_META[sourceType].label;
}

export function getRendererName(sourceType: SourceType): string {
  return STREAM_RENDERER_TYPES[sourceType];
}

export function getPayload<T>(event: StandardEvent): T {
  return event.payload as T;
}

export function getTelemetryHistory(events: StandardEvent[]): Array<{ timestamp: number; [key: string]: number }> {
  return events
    .filter((event) => event.source_type === "telemetry")
    .slice(0, 20)
    .reverse()
    .map((event) => {
      const payload = getPayload<TelemetryPayload>(event);
      const point: { timestamp: number; [key: string]: number } = { timestamp: event.timestamp };
      payload.readings?.forEach((reading) => {
        point[reading.metric] = reading.value;
      });
      return point;
    });
}

export function getEventSummary(event: StandardEvent): string {
  if (event.source_type === "vision") {
    const payload = getPayload<VisionPayload>(event);
    return `${payload.detections?.length ?? 0} detections · frame ${payload.frameNumber ?? "—"}`;
  }
  if (event.source_type === "telemetry") {
    const payload = getPayload<TelemetryPayload>(event);
    return `${payload.readings?.length ?? 0} metrics · ${payload.sensorId ?? "sensor"}`;
  }
  const payload = getPayload<DiagnosticsPayload>(event);
  return `${payload.component ?? "system"} · ${payload.logLevel ?? "LOG"}`;
}

export function mergeEvent(events: StandardEvent[], nextEvent: StandardEvent): StandardEvent[] {
  return [nextEvent, ...events.filter((event) => event.event_id !== nextEvent.event_id)].slice(0, MAX_FEED_EVENTS);
}

export function getStreamState(events: StandardEvent[], sourceType: SourceType, connected: boolean): "live" | "standby" | "offline" {
  if (!connected) return "offline";
  return events.some((event) => event.source_type === sourceType && Date.now() - event.timestamp < 10000) ? "live" : "standby";
}

export function getStatusDot(status: string): string {
  if (status === "live" || status === "healthy") return "bg-emerald-500";
  if (status === "connecting" || status === "standby") return "bg-amber-500";
  if (status === "offline" || status === "error") return "bg-rose-500";
  return "bg-slate-400";
}

export function getStatusTone(status: string): string {
  if (status === "live" || status === "healthy") return "text-emerald-700";
  if (status === "connecting" || status === "standby") return "text-amber-700";
  if (status === "offline" || status === "error") return "text-rose-700";
  return "text-slate-600";
}

export function exportFilename(now = new Date()): string {
  return `omnisight-buffer-${now.toISOString().replace(/[:.]/g, "-")}.json`;
}

export function downloadJson(snapshot: unknown, filename = exportFilename()): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function downloadBufferSnapshot(): Promise<void> {
  const response = await fetch(API_PATHS.bufferExport);
  if (!response.ok) throw new Error(`Buffer export failed: ${response.status}`);
  downloadJson(await response.json());
}

export function makeSubscribeMessage(sourceType: SourceType): string {
  return JSON.stringify({ type: "subscribe", sourceType });
}

export function makeUnsubscribeMessage(sourceType: SourceType): string {
  return JSON.stringify({ type: "unsubscribe", sourceType });
}

export function makePingMessage(): string {
  return JSON.stringify({ type: "ping" });
}

export const SAMPLE_EVENTS: StandardEvent[] = [
  {
    event_id: "sample-telemetry",
    timestamp: Date.now() - 1000,
    source_type: "telemetry",
    severity: "info",
    headline: "Telemetry readings nominal",
    payload: {
      sensorId: "sensor-telemetry-engine-01",
      readings: [
        { metric: "temperature", value: 48.2, unit: "°C", timestamp: Date.now() - 1000 },
        { metric: "pressure", value: 62.4, unit: "kPa", timestamp: Date.now() - 1000 },
        { metric: "humidity", value: 41.1, unit: "%", timestamp: Date.now() - 1000 },
        { metric: "vibration", value: 2.4, unit: "mm/s", timestamp: Date.now() - 1000 },
      ],
      aggregatedStats: { min: 2.4, max: 62.4, avg: 38.5 },
    },
  },
  {
    event_id: "sample-diagnostics",
    timestamp: Date.now() - 2200,
    source_type: "diagnostics",
    severity: "warning",
    headline: "[cache] Retry attempt",
    payload: {
      logId: "sample-log",
      logLevel: "WARN",
      component: "cache",
      message: "Retry attempt",
      context: { requestId: "req-sample", duration: 128 },
      timestamp: Date.now() - 2200,
    },
  },
];

export const EMPTY_EVENT: StandardEvent = {
  event_id: "empty",
  timestamp: Date.now(),
  source_type: "diagnostics",
  severity: "info",
  headline: "Waiting for live events",
  payload: {
    logId: "empty",
    logLevel: "INFO",
    component: "dashboard",
    message: "Subscribe to a stream to receive events.",
    context: {},
    timestamp: Date.now(),
  },
};
