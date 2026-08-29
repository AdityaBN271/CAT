import { useMemo, useState } from "react";
import { Activity, Archive, ArrowUpRight, Box, CircleDot, Download, GitBranch, RadioTower, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { StreamRenderer } from "@/components/StreamRenderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOmniSightSocket } from "@/hooks/useOmniSightSocket";
import {
  BUFFER_WINDOW_SECONDS,
  EMPTY_EVENT,
  EventSeverity,
  SAMPLE_EVENTS,
  SourceType,
  StandardEvent,
  STREAM_META,
  STREAM_TYPES,
  downloadBufferSnapshot,
  formatTimestamp,
  getEventSummary,
  getRendererName,
  getSeverityLabel,
  getSourceLabel,
  getStatusDot,
  getStatusTone,
  getStreamState,
  mergeEvent,
  safeJson,
  severityClasses,
  sourceClasses,
} from "@/lib/omnisight";

const DEMO_VISION_EVENT: StandardEvent = {
  event_id: "sample-vision",
  timestamp: Date.now() - 3400,
  source_type: "vision",
  severity: "info",
  headline: "Inspection frame nominal",
  payload: {
    frameId: "frame-000184",
    frameNumber: 184,
    detections: [
      { objectClass: "assembly", confidence: 0.97, boundingBox: { x: 340, y: 160, width: 260, height: 180 } },
      { objectClass: "anomaly", confidence: 0.82, boundingBox: { x: 760, y: 300, width: 140, height: 90 } },
    ],
    processingTimeMs: 18.4,
    frameWidth: 1280,
    frameHeight: 720,
  },
};

const DEMO_EVENTS = mergeEvent([...SAMPLE_EVENTS], DEMO_VISION_EVENT);

const severityOrder: EventSeverity[] = ["critical", "error", "warning", "info"];

function MetricCard({ label, value, detail, icon: Icon, accent }: { label: string; value: string; detail: string; icon: typeof Activity; accent: string }) {
  return (
    <Card className="blueprint-card relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 ${accent}`} />
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="technical-label">{label}</p>
          <p className="mt-3 font-display text-3xl font-black tracking-tight text-slate-950">{value}</p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">{detail}</p>
        </div>
        <div className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm">
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}

function StatusPanel({ sourceType, events, connected, onSelect, active }: { sourceType: SourceType; events: StandardEvent[]; connected: boolean; onSelect: (sourceType: SourceType) => void; active: boolean }) {
  const state = getStreamState(events, sourceType, connected);
  const latest = events.find((event) => event.source_type === sourceType);
  return (
    <button type="button" onClick={() => onSelect(sourceType)} className={`group w-full rounded-xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${active ? "border-slate-950 shadow-md" : "border-slate-200"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-lg border ${sourceClasses(sourceType)}`}>
            {sourceType === "vision" ? "◫" : sourceType === "telemetry" ? "∿" : "⌁"}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">{getSourceLabel(sourceType)}</p>
            <p className="truncate text-sm font-semibold text-slate-950">{STREAM_META[sourceType].description}</p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
          <span className={`h-2 w-2 rounded-full ${getStatusDot(state)}`} />
          {state}
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4 border-t border-dashed border-slate-200 pt-3">
        <div className="min-w-0">
          <p className={`font-mono text-[10px] uppercase tracking-[0.14em] ${getStatusTone(state)}`}>{getRendererName(sourceType)} selected</p>
          <p className="mt-1 truncate text-xs text-slate-500">{latest?.headline ?? "Waiting for event signal"}</p>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

function EventRow({ event, selected, onSelect }: { event: StandardEvent; selected: boolean; onSelect: (event: StandardEvent) => void }) {
  return (
    <button type="button" onClick={() => onSelect(event)} className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-dashed border-slate-200 px-4 py-3 text-left transition-colors last:border-0 hover:bg-slate-50 ${selected ? "bg-cyan-50/60" : "bg-white/40"}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${event.severity === "critical" ? "bg-fuchsia-600" : event.severity === "error" ? "bg-rose-500" : event.severity === "warning" ? "bg-amber-500" : "bg-sky-500"}`} />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] ${sourceClasses(event.source_type)}`}>{getSourceLabel(event.source_type)}</span>
          <span className="truncate text-sm font-medium text-slate-800">{event.headline}</span>
        </span>
        <span className="mt-1 block truncate font-mono text-[10px] text-slate-500">{getEventSummary(event)}</span>
      </span>
      <span className="text-right font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">{formatTimestamp(event.timestamp)}</span>
    </button>
  );
}

export default function Home() {
  const { events: liveEvents, status, connected, lastMessageAt, errorMessage, reconnect } = useOmniSightSocket();
  const [activeSource, setActiveSource] = useState<SourceType>("vision");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const displayEvents = useMemo(() => (liveEvents.length > 0 ? liveEvents : DEMO_EVENTS), [liveEvents]);
  const activeEvent = useMemo(() => displayEvents.find((event) => event.source_type === activeSource) ?? EMPTY_EVENT, [activeSource, displayEvents]);

  const severityCounts = useMemo(() => severityOrder.map((severity) => ({ severity, count: liveEvents.filter((event) => event.severity === severity).length })), [liveEvents]);
  const liveCount = liveEvents.length;

  async function handleExport() {
    setIsExporting(true);
    try {
      await downloadBufferSnapshot();
      toast.success("Buffer snapshot downloaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Buffer export failed");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <DashboardLayout requireAuth={false}>
      <main className="blueprint-grid min-h-screen bg-white text-slate-950">
        <div className="mx-auto max-w-[1680px] px-5 py-6 sm:px-8 lg:px-10">
          <div className="mb-8 flex flex-col gap-6 border-b border-slate-200 pb-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
                <span className="rounded-full border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-cyan-700">{status}</span>
                <span>OS-STREAM / {BUFFER_WINDOW_SECONDS} SEC WINDOW</span>
                <span className="text-slate-300">·</span>
                <span>v0.1 architecture</span>
              </div>
              <h1 className="font-display text-4xl font-black tracking-[-0.04em] text-slate-950 sm:text-6xl">Control plane for<br /><span className="text-slate-400">what happens now.</span></h1>
              <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">A domain-agnostic industrial monitoring surface. Concrete engines stay behind the <span className="font-mono text-slate-900">BaseEngine</span> boundary; <span className="font-mono text-slate-900">source_type</span> selects the renderer.</p>
            </div>
            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500"><span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "bg-amber-500"}`} />{connected ? "shared WebSocket live" : "demo surface / reconnecting"}</div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={reconnect} className="rounded-full border-slate-300 bg-white font-mono text-[10px] uppercase tracking-[0.14em]">Reconnect</Button>
                <Button onClick={handleExport} disabled={isExporting} className="rounded-full bg-slate-950 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-slate-800"><Download className="mr-2 h-3.5 w-3.5" />{isExporting ? "Preparing" : "Export buffer JSON"}</Button>
              </div>
            </div>
          </div>

          {errorMessage && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-mono text-[11px] text-amber-800">{errorMessage} · auto-reconnect remains enabled.</div>}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Events captured" value={String(liveCount || displayEvents.length)} detail={connected ? "validated live events" : "preview events / socket pending"} icon={Activity} accent="bg-cyan-400" />
            <MetricCard label="Memory window" value={`${BUFFER_WINDOW_SECONDS}s`} detail="rolling raw event buffer" icon={Archive} accent="bg-pink-300" />
            <MetricCard label="Engine plug-ins" value="03" detail="vision · telemetry · diagnostics" icon={GitBranch} accent="bg-sky-300" />
            <MetricCard label="Schema fields" value="06" detail="strict event contract" icon={ShieldCheck} accent="bg-slate-950" />
          </div>

          <section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.85fr)]">
            <div className="space-y-6">
              <Card className="blueprint-card overflow-hidden">
                <CardHeader className="border-b border-dashed border-slate-200 bg-white/75 px-5 py-4 sm:px-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div><p className="technical-label">01 / selected renderer</p><CardTitle className="mt-1 font-display text-2xl font-black tracking-tight">{getSourceLabel(activeEvent.source_type)} stream</CardTitle></div>
                    <Badge variant="outline" className="w-fit rounded-full border-slate-300 bg-white font-mono text-[10px] uppercase tracking-[0.14em]">{getRendererName(activeEvent.source_type)} · source_type</Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-6"><StreamRenderer event={activeEvent} history={displayEvents} /></CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-3">
                {STREAM_TYPES.map((sourceType) => <StatusPanel key={sourceType} sourceType={sourceType} events={liveEvents} connected={connected} active={activeSource === sourceType} onSelect={setActiveSource} />)}
              </div>
            </div>

            <div className="space-y-6">
              <Card className="blueprint-card overflow-hidden">
                <CardHeader className="border-b border-dashed border-slate-200 px-5 py-4"><div className="flex items-center justify-between"><div><p className="technical-label">02 / live feed</p><CardTitle className="mt-1 font-display text-xl font-black">Newest signals</CardTitle></div><RadioTower className="h-5 w-5 text-cyan-600" /></div></CardHeader>
                <CardContent className="p-0">
                  <div className="max-h-[360px] overflow-y-auto">{displayEvents.slice(0, 8).map((event) => <EventRow key={event.event_id} event={event} selected={selectedEventId === event.event_id} onSelect={(next) => { setSelectedEventId(next.event_id); setActiveSource(next.source_type); }} />)}</div>
                  <div className="border-t border-dashed border-slate-200 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">{connected ? "live events / newest first" : "preview events / waiting for socket"}</div>
                </CardContent>
              </Card>

              <Card className="blueprint-card">
                <CardHeader className="px-5 py-4"><div className="flex items-center justify-between"><div><p className="technical-label">03 / severity matrix</p><CardTitle className="mt-1 font-display text-xl font-black">Operational posture</CardTitle></div><CircleDot className="h-5 w-5 text-pink-500" /></div></CardHeader>
                <CardContent className="space-y-3 px-5 pb-5">
                  {severityCounts.map(({ severity, count }) => <div key={severity} className={`flex items-center justify-between rounded-lg border px-3 py-2.5 ${severityClasses(severity)}`}><span className="font-mono text-[10px] uppercase tracking-[0.18em]">{getSeverityLabel(severity)}</span><span className="font-display text-lg font-black">{count}</span></div>)}
                </CardContent>
              </Card>
            </div>
          </section>

          <section className="mt-8 grid gap-4 lg:grid-cols-3">
            <Card className="blueprint-card"><CardContent className="p-5"><div className="flex items-center gap-3"><Box className="h-4 w-4 text-cyan-600" /><p className="technical-label">buffer manager</p></div><p className="mt-4 font-mono text-xs leading-5 text-slate-600">Raw frames and dicts remain in a rolling {BUFFER_WINDOW_SECONDS}-second memory window. Export is served on demand as JSON.</p></CardContent></Card>
            <Card className="blueprint-card"><CardContent className="p-5"><div className="flex items-center gap-3"><GitBranch className="h-4 w-4 text-pink-600" /><p className="technical-label">plugin boundary</p></div><p className="mt-4 font-mono text-xs leading-5 text-slate-600">The core loop only sees BaseEngine methods. Domain-specific processors live exclusively inside the engines directory.</p></CardContent></Card>
            <Card className="blueprint-card"><CardContent className="p-5"><div className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-slate-700" /><p className="technical-label">event schema</p></div><p className="mt-4 break-words font-mono text-xs leading-5 text-slate-600">{safeJson({ event_id: "…", timestamp: "…", source_type: "…", severity: "…", headline: "…", payload: "…" })}</p></CardContent></Card>
          </section>

          <footer className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>OmniSight / blueprint control plane</span><span>last event {lastMessageAt ? formatTimestamp(lastMessageAt) : "—"} · data-agnostic by design</span></footer>
        </div>
      </main>
    </DashboardLayout>
  );
}
