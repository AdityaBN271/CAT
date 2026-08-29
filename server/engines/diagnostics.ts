/**
 * DiagnosticsEngine
 *
 * Processes log/diagnostic data and produces StandardEvents.
 * Demonstrates the BaseEngine interface for text/log processing.
 */

import { BaseEngine, StandardEvent, SourceType } from "./base";
import { nanoid } from "nanoid";

export interface DiagnosticsPayload {
  logId: string;
  logLevel: "DEBUG" | "INFO" | "WARN" | "ERROR";
  component: string;
  message: string;
  stackTrace?: string;
  context: Record<string, unknown>;
  timestamp: number;
}

/**
 * DiagnosticsEngine processes system logs and diagnostic messages.
 * This is a demonstration implementation that simulates log collection.
 */
export class DiagnosticsEngine extends BaseEngine {
  private logCount: number = 0;
  private isInitialized: boolean = false;
  private errorCount: number = 0;

  constructor(engineId: string = "diagnostics-engine-01") {
    super("diagnostics" as SourceType, engineId);
  }

  async initialize(): Promise<void> {
    console.log(`[DiagnosticsEngine] Initializing ${this.engineId}...`);
    // Simulate initialization (e.g., connecting to log aggregator)
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.isInitialized = true;
    console.log(
      `[DiagnosticsEngine] ${this.engineId} initialized successfully`
    );
  }

  async processData(rawData: unknown): Promise<StandardEvent> {
    if (!this.isInitialized) {
      throw new Error("DiagnosticsEngine not initialized");
    }

    // Simulate collecting log entries
    this.logCount++;

    // Generate realistic log data
    const logLevels: Array<"DEBUG" | "INFO" | "WARN" | "ERROR"> = [
      "DEBUG",
      "INFO",
      "WARN",
      "ERROR",
    ];
    const components = [
      "api-server",
      "database",
      "cache",
      "worker",
      "scheduler",
    ];
    const messages = [
      "Request processed successfully",
      "Connection established",
      "Cache miss detected",
      "Retry attempt",
      "Timeout occurred",
      "Resource exhausted",
      "Invalid configuration",
      "Unexpected error",
    ];

    // Randomly select log data (weighted towards INFO/DEBUG)
    const rand = Math.random();
    let logLevel: "DEBUG" | "INFO" | "WARN" | "ERROR";
    if (rand < 0.4) logLevel = "DEBUG";
    else if (rand < 0.7) logLevel = "INFO";
    else if (rand < 0.9) logLevel = "WARN";
    else {
      logLevel = "ERROR";
      this.errorCount++;
    }

    const component = components[Math.floor(Math.random() * components.length)]!;
    const message = messages[Math.floor(Math.random() * messages.length)]!;

    // Map log level to severity
    let severity: "info" | "warning" | "error" | "critical" = "info";
    if (logLevel === "WARN") severity = "warning";
    else if (logLevel === "ERROR") severity = "error";
    if (this.errorCount > 5) severity = "critical";

    const payload: DiagnosticsPayload = {
      logId: nanoid(),
      logLevel,
      component,
      message,
      stackTrace:
        logLevel === "ERROR"
          ? this.generateStackTrace()
          : undefined,
      context: {
        requestId: nanoid(),
        userId: Math.floor(Math.random() * 1000),
        duration: Math.random() * 1000,
      },
      timestamp: Date.now(),
    };

    return {
      event_id: nanoid(),
      timestamp: Date.now(),
      source_type: "diagnostics",
      severity,
      headline: `[${component}] ${message}`,
      payload: payload as unknown as Record<string, unknown>,
    };
  }

  async isHealthy(): Promise<boolean> {
    // Health reflects readiness; an engine may be healthy before its first log.
    // Unhealthy only after repeated processing errors.
    return this.isInitialized && this.errorCount < 20;
  }

  async shutdown(): Promise<void> {
    console.log(`[DiagnosticsEngine] Shutting down ${this.engineId}...`);
    this.isInitialized = false;
    console.log(
      `[DiagnosticsEngine] ${this.engineId} shut down successfully`
    );
  }

  getMetadata() {
    return {
      ...super.getMetadata(),
      logCount: this.logCount,
      errorCount: this.errorCount,
      isInitialized: this.isInitialized,
    };
  }

  private generateStackTrace(): string {
    return `at DiagnosticsEngine.processData (diagnostics.ts:${Math.floor(Math.random() * 100)})
  at async WebSocketHandler.onMessage (websocket.ts:${Math.floor(Math.random() * 100)})
  at async EventEmitter.emit (events.js:${Math.floor(Math.random() * 100)})`;
  }
}
