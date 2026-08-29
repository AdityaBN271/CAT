/**
 * VisionEngine
 *
 * Processes vision/video stream data and produces StandardEvents.
 * Demonstrates the BaseEngine interface for image/video processing.
 */

import { BaseEngine, StandardEvent, SourceType } from "./base";
import { nanoid } from "nanoid";

export interface VisionPayload {
  frameId: string;
  frameNumber: number;
  detections: Array<{
    objectClass: string;
    confidence: number;
    boundingBox: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
  processingTimeMs: number;
  frameWidth: number;
  frameHeight: number;
}

/**
 * VisionEngine processes video frames and detects objects/anomalies.
 * This is a demonstration implementation that simulates vision processing.
 */
export class VisionEngine extends BaseEngine {
  private frameCount: number = 0;
  private isInitialized: boolean = false;

  constructor(engineId: string = "vision-engine-01") {
    super("vision" as SourceType, engineId);
  }

  async initialize(): Promise<void> {
    console.log(`[VisionEngine] Initializing ${this.engineId}...`);
    // Simulate initialization (e.g., loading ML model, connecting to camera)
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.isInitialized = true;
    console.log(`[VisionEngine] ${this.engineId} initialized successfully`);
  }

  async processData(rawData: unknown): Promise<StandardEvent> {
    if (!this.isInitialized) {
      throw new Error("VisionEngine not initialized");
    }

    // Simulate processing a video frame
    const frameData = rawData as Record<string, unknown>;
    this.frameCount++;

    // Simulate object detection with random results
    const detectionCount = Math.floor(Math.random() * 5);
    const detections = Array.from({ length: detectionCount }, () => ({
      objectClass: ["person", "vehicle", "anomaly"][
        Math.floor(Math.random() * 3)
      ],
      confidence: 0.85 + Math.random() * 0.15,
      boundingBox: {
        x: Math.random() * 800,
        y: Math.random() * 600,
        width: 50 + Math.random() * 150,
        height: 50 + Math.random() * 150,
      },
    }));

    // Determine severity based on detections
    let severity: "info" | "warning" | "error" | "critical" = "info";
    let headline = "Frame processed";

    if (detections.length > 0) {
      const hasAnomalies = detections.some((d) => d.objectClass === "anomaly");
      if (hasAnomalies) {
        severity = "warning";
        headline = "Anomaly detected in video stream";
      } else {
        headline = `${detections.length} object(s) detected`;
      }
    }

    const payload: VisionPayload = {
      frameId: nanoid(),
      frameNumber: this.frameCount,
      detections,
      processingTimeMs: Math.random() * 50 + 10,
      frameWidth: 1920,
      frameHeight: 1080,
    };

    return {
      event_id: nanoid(),
      timestamp: Date.now(),
      source_type: "vision",
      severity,
      headline,
      payload: payload as unknown as Record<string, unknown>,
    };
  }

  async isHealthy(): Promise<boolean> {
    // Health reflects readiness, not whether the first frame has already arrived.
    return this.isInitialized;
  }

  async shutdown(): Promise<void> {
    console.log(`[VisionEngine] Shutting down ${this.engineId}...`);
    this.isInitialized = false;
    console.log(`[VisionEngine] ${this.engineId} shut down successfully`);
  }

  getMetadata() {
    return {
      ...super.getMetadata(),
      frameCount: this.frameCount,
      isInitialized: this.isInitialized,
    };
  }
}
