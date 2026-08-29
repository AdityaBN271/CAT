import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StreamRenderer } from "./StreamRenderer";
import type { StandardEvent } from "@/lib/omnisight";

const common = {
  timestamp: 1_700_000_000_000,
  severity: "info" as const,
};

describe("StreamRenderer", () => {
  it("selects VideoCanvas for vision events", () => {
    const event: StandardEvent = {
      ...common,
      event_id: "vision-test",
      source_type: "vision",
      headline: "Object detected",
      payload: {
        frameId: "frame-1",
        frameNumber: 1,
        detections: [],
        processingTimeMs: 12,
        frameWidth: 640,
        frameHeight: 360,
      },
    };

    expect(renderToStaticMarkup(<StreamRenderer event={event} />)).toContain(
      'data-renderer="VideoCanvas"',
    );
  });

  it("selects RechartsLine for telemetry events", () => {
    const event: StandardEvent = {
      ...common,
      event_id: "telemetry-test",
      source_type: "telemetry",
      headline: "Telemetry nominal",
      payload: {
        sensorId: "sensor-1",
        readings: [{ metric: "temperature", value: 42, unit: "°C", timestamp: common.timestamp }],
        aggregatedStats: { min: 42, max: 42, avg: 42 },
      },
    };

    expect(renderToStaticMarkup(<StreamRenderer event={event} />)).toContain(
      'data-renderer="RechartsLine"',
    );
  });

  it("selects TextLog for diagnostics events", () => {
    const event: StandardEvent = {
      ...common,
      event_id: "diagnostics-test",
      source_type: "diagnostics",
      headline: "Cache retry",
      payload: {
        logId: "log-1",
        logLevel: "WARN",
        component: "cache",
        message: "Retry attempt",
        context: { requestId: "request-1" },
        timestamp: common.timestamp,
      },
    };

    expect(renderToStaticMarkup(<StreamRenderer event={event} />)).toContain(
      'data-renderer="TextLog"',
    );
  });
});
