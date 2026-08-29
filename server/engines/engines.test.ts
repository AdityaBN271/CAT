import { describe, expect, it } from "vitest";
import { BaseEngine, StandardEvent } from "./base";
import { DequeBufferManager } from "./buffer";

class TestEngine extends BaseEngine {
  constructor() {
    super("diagnostics", "test-engine");
  }

  async initialize(): Promise<void> {}

  async processData(rawData: unknown): Promise<StandardEvent> {
    return {
      event_id: "test-event",
      timestamp: Date.now(),
      source_type: this.getSourceType(),
      severity: "info",
      headline: "Test event",
      payload: { rawData },
    };
  }

  async isHealthy(): Promise<boolean> {
    return true;
  }

  async shutdown(): Promise<void> {}
}

describe("BaseEngine contract", () => {
  it("exposes identity through the abstract interface and emits the strict event fields", async () => {
    const engine: BaseEngine = new TestEngine();
    const event = await engine.processData({ message: "hello" });

    expect(engine.getEngineId()).toBe("test-engine");
    expect(engine.getSourceType()).toBe("diagnostics");
    expect(Object.keys(event).sort()).toEqual([
      "event_id",
      "headline",
      "payload",
      "severity",
      "source_type",
      "timestamp",
    ]);
    expect(await engine.isHealthy()).toBe(true);
  });
});

describe("DequeBufferManager", () => {
  it("keeps only events inside the configured rolling window", () => {
    const buffer = new DequeBufferManager(10_000);
    const now = Date.now();
    const fresh: StandardEvent = {
      event_id: "fresh",
      timestamp: now,
      source_type: "telemetry",
      severity: "info",
      headline: "Fresh",
      payload: { value: 42 },
    };
    const stale: StandardEvent = { ...fresh, event_id: "stale", timestamp: now - 10_001 };

    buffer.addEvents([stale, fresh]);

    expect(buffer.getEvents().map((event) => event.event_id)).toEqual(["fresh"]);
    expect(buffer.getStats()).toMatchObject({ totalEvents: 1, windowSizeMs: 10_000 });
  });

  it("serializes a JSON snapshot with stats and events", () => {
    const buffer = new DequeBufferManager();
    const event: StandardEvent = {
      event_id: "snapshot",
      timestamp: Date.now(),
      source_type: "vision",
      severity: "warning",
      headline: "Snapshot",
      payload: { frame: 1 },
    };

    buffer.addEvent(event);
    const snapshot = JSON.parse(buffer.serializeToJSON()) as { events: StandardEvent[]; stats: { totalEvents: number } };

    expect(snapshot.stats.totalEvents).toBe(1);
    expect(snapshot.events[0]?.event_id).toBe("snapshot");
  });
});
