import React, { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";

export interface VideoCanvasProps {
  frameData?: {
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
  };
  headline: string;
  severity: "info" | "warning" | "error" | "critical";
}

/**
 * VideoCanvas Component
 *
 * Renders vision/video stream data with object detection overlays.
 * Displays a simulated video feed with bounding boxes for detected objects.
 */
export function VideoCanvas({
  frameData,
  headline,
  severity,
}: VideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !frameData) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = frameData.frameWidth;
    canvas.height = frameData.frameHeight;

    // Draw background (simulated video frame)
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#1a1a2e");
    gradient.addColorStop(1, "#16213e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid pattern
    ctx.strokeStyle = "rgba(0, 255, 200, 0.1)";
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 50) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 50) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }

    // Draw detections
    frameData.detections.forEach((detection, index) => {
      const { boundingBox, objectClass, confidence } = detection;

      // Color based on object class
      let color = "rgba(0, 255, 200, 0.8)"; // cyan
      if (objectClass === "anomaly") {
        color = "rgba(255, 100, 150, 0.8)"; // pink
      } else if (objectClass === "vehicle") {
        color = "rgba(255, 200, 0, 0.8)"; // yellow
      }

      // Draw bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        boundingBox.x,
        boundingBox.y,
        boundingBox.width,
        boundingBox.height
      );

      // Draw label background
      ctx.fillStyle = color;
      const label = `${objectClass} ${(confidence * 100).toFixed(0)}%`;
      const textMetrics = ctx.measureText(label);
      const labelHeight = 20;
      const labelWidth = textMetrics.width + 8;

      ctx.fillRect(
        boundingBox.x,
        boundingBox.y - labelHeight - 4,
        labelWidth,
        labelHeight
      );

      // Draw label text
      ctx.fillStyle = "#000";
      ctx.font = "12px 'JetBrains Mono'";
      ctx.fillText(label, boundingBox.x + 4, boundingBox.y - 8);

      // Draw detection index
      ctx.fillStyle = color;
      ctx.font = "bold 14px 'Inter'";
      ctx.fillText(`#${index + 1}`, boundingBox.x + 4, boundingBox.y + 20);
    });

    // Draw frame info
    ctx.fillStyle = "rgba(0, 255, 200, 0.6)";
    ctx.font = "12px 'JetBrains Mono'";
    ctx.fillText(`Frame: ${frameData.frameNumber}`, 10, 25);
    ctx.fillText(
      `Processing: ${frameData.processingTimeMs.toFixed(1)}ms`,
      10,
      45
    );
    ctx.fillText(`Detections: ${frameData.detections.length}`, 10, 65);
  }, [frameData]);

  const severityClass = {
    info: "border-blue-400",
    warning: "border-amber-400",
    error: "border-red-500",
    critical: "border-red-700",
  }[severity];

  return (
    <Card data-renderer="VideoCanvas" className={`p-4 border-2 ${severityClass} wireframe-shape`}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-technical text-sm font-semibold text-foreground">
            {headline}
          </h3>
          <span
            className={`text-xs font-mono px-2 py-1 rounded bg-card border border-border severity-${severity}`}
          >
            {severity.toUpperCase()}
          </span>
        </div>

        {frameData ? (
          <div className="relative bg-black rounded-lg overflow-hidden">
            <canvas
              ref={canvasRef}
              className="w-full h-auto max-h-96 mx-auto"
              style={{ aspectRatio: "16/9" }}
            />
            <div className="absolute top-2 right-2 flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 pulse-live" />
              <span className="text-xs font-mono text-green-500">LIVE</span>
            </div>
          </div>
        ) : (
          <div className="bg-card border border-dashed border-border rounded-lg p-8 flex items-center justify-center">
            <p className="text-sm text-muted">No frame data available</p>
          </div>
        )}

        {frameData && (
          <div className="grid grid-cols-3 gap-2 text-xs font-technical">
            <div className="bg-card p-2 rounded border border-border">
              <div className="text-muted">Frame</div>
              <div className="font-semibold">{frameData.frameNumber}</div>
            </div>
            <div className="bg-card p-2 rounded border border-border">
              <div className="text-muted">Detections</div>
              <div className="font-semibold">{frameData.detections.length}</div>
            </div>
            <div className="bg-card p-2 rounded border border-border">
              <div className="text-muted">Process Time</div>
              <div className="font-semibold">
                {frameData.processingTimeMs.toFixed(1)}ms
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
