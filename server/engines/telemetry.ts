/**
 * TelemetryEngine
 *
 * Processes sensor/telemetry data and produces StandardEvents.
 * Demonstrates the BaseEngine interface for time-series data processing.
 */

import { BaseEngine, StandardEvent, SourceType } from "./base";
import { nanoid } from "nanoid";

export interface TelemetryPayload {
  sensorId: string;
  readings: Array<{
    metric: string;
    value: number;
    unit: string;
    timestamp: number;
  }>;
  aggregatedStats: {
    min: number;
    max: number;
    avg: number;
  };
}

/**
 * TelemetryEngine processes sensor readings and time-series data.
 * This is a demonstration implementation that simulates telemetry collection.
 */
export class TelemetryEngine extends BaseEngine {
  private readingCount: number = 0;
  private isInitialized: boolean = false;
  private lastReadings: Map<string, number> = new Map();

  constructor(engineId: string = "telemetry-engine-01") {
    super("telemetry" as SourceType, engineId);
  }

  async initialize(): Promise<void> {
    console.log(`[TelemetryEngine] Initializing ${this.engineId}...`);
    // Simulate initialization (e.g., connecting to sensor network)
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.isInitialized = true;
    console.log(`[TelemetryEngine] ${this.engineId} initialized successfully`);
  }

  async processData(rawData: unknown): Promise<StandardEvent> {
    if (!this.isInitialized) {
      throw new Error("TelemetryEngine not initialized");
    }

    // Simulate collecting sensor readings
    this.readingCount++;

    // Generate realistic sensor data
    const metrics = ["temperature", "pressure", "humidity", "vibration"];
    const readings = metrics.map((metric) => {
      // Simulate sensor drift and variation
      const baseValue = this.lastReadings.get(metric) || 50;
      const variation = (Math.random() - 0.5) * 10;
      const value = Math.max(0, baseValue + variation);
      this.lastReadings.set(metric, value);

      return {
        metric,
        value: Math.round(value * 100) / 100,
        unit: this.getUnitForMetric(metric),
        timestamp: Date.now(),
      };
    });

    // Calculate aggregated stats
    const values = readings.map((r) => r.value);
    const aggregatedStats = {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
    };

    // Determine severity based on readings
    let severity: "info" | "warning" | "error" | "critical" = "info";
    let headline = "Telemetry readings nominal";

    // Check for anomalies
    const hasWarning = readings.some((r) => {
      if (r.metric === "temperature" && r.value > 80) return true;
      if (r.metric === "vibration" && r.value > 5) return true;
      if (r.metric === "pressure" && r.value > 100) return true;
      return false;
    });

    if (hasWarning) {
      severity = "warning";
      headline = "Telemetry readings out of normal range";
    }

    const payload: TelemetryPayload = {
      sensorId: `sensor-${this.engineId}`,
      readings,
      aggregatedStats,
    };

    return {
      event_id: nanoid(),
      timestamp: Date.now(),
      source_type: "telemetry",
      severity,
      headline,
      payload: payload as unknown as Record<string, unknown>,
    };
  }

  async isHealthy(): Promise<boolean> {
    // Health reflects readiness, not whether the first reading has already arrived.
    return this.isInitialized;
  }

  async shutdown(): Promise<void> {
    console.log(`[TelemetryEngine] Shutting down ${this.engineId}...`);
    this.isInitialized = false;
    this.lastReadings.clear();
    console.log(`[TelemetryEngine] ${this.engineId} shut down successfully`);
  }

  getMetadata() {
    return {
      ...super.getMetadata(),
      readingCount: this.readingCount,
      isInitialized: this.isInitialized,
      lastReadings: Object.fromEntries(this.lastReadings),
    };
  }

  private getUnitForMetric(metric: string): string {
    const units: Record<string, string> = {
      temperature: "°C",
      pressure: "kPa",
      humidity: "%",
      vibration: "mm/s",
    };
    return units[metric] || "unit";
  }
}
