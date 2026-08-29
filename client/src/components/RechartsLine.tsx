import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/card";

export interface RechartsLineProps {
  telemetryData?: {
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
  };
  headline: string;
  severity: "info" | "warning" | "error" | "critical";
  historicalData?: Array<{
    timestamp: number;
    [key: string]: number;
  }>;
}

/**
 * RechartsLine Component
 *
 * Renders telemetry/sensor data as a line chart.
 * Displays multiple metrics over time with aggregated statistics.
 */
export function RechartsLine({
  telemetryData,
  headline,
  severity,
  historicalData = [],
}: RechartsLineProps) {
  // Prepare chart data
  const chartData = useMemo(() => {
    if (!telemetryData || telemetryData.readings.length === 0) {
      return [];
    }

    // Group readings by metric and create time-series data
    const dataMap = new Map<
      number,
      Record<string, number | string | undefined>
    >();

    telemetryData.readings.forEach((reading) => {
      const timestamp = reading.timestamp;
      if (!dataMap.has(timestamp)) {
        dataMap.set(timestamp, { timestamp });
      }
      const entry = dataMap.get(timestamp)!;
      entry[reading.metric] = reading.value;
    });

    // Convert to array and sort by timestamp
    return Array.from(dataMap.values())
      .sort((a, b) => (a.timestamp as number) - (b.timestamp as number))
      .slice(-20); // Keep last 20 data points
  }, [telemetryData]);

  const severityClass = {
    info: "border-blue-400",
    warning: "border-amber-400",
    error: "border-red-500",
    critical: "border-red-700",
  }[severity];

  const metricColors: Record<string, string> = {
    temperature: "#00ffc8",
    pressure: "#ff6496",
    humidity: "#ffc800",
    vibration: "#00d4ff",
  };

  return (
    <Card data-renderer="RechartsLine" className={`p-4 border-2 ${severityClass} wireframe-shape`}>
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

        {chartData.length > 0 ? (
          <div className="bg-card rounded-lg p-3 border border-border">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(0, 255, 200, 0.1)"
                />
                <XAxis
                  dataKey="timestamp"
                  stroke="rgba(200, 200, 200, 0.5)"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return date.toLocaleTimeString();
                  }}
                />
                <YAxis
                  stroke="rgba(200, 200, 200, 0.5)"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    border: "1px solid rgba(0, 255, 200, 0.5)",
                    borderRadius: "4px",
                    color: "#fff",
                  }}
                  labelStyle={{ color: "#fff" }}
                  formatter={(value) => {
                    if (typeof value === "number") {
                      return value.toFixed(2);
                    }
                    return value;
                  }}
                />
                <Legend
                  wrapperStyle={{ color: "rgba(200, 200, 200, 0.8)" }}
                />
                {telemetryData?.readings &&
                  Array.from(
                    new Set(telemetryData.readings.map((r) => r.metric))
                  ).map((metric) => (
                    <Line
                      key={metric}
                      type="monotone"
                      dataKey={metric}
                      stroke={metricColors[metric] || "#00ffc8"}
                      dot={false}
                      isAnimationActive={false}
                      strokeWidth={2}
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="bg-card border border-dashed border-border rounded-lg p-8 flex items-center justify-center">
            <p className="text-sm text-muted">No telemetry data available</p>
          </div>
        )}

        {telemetryData && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 text-xs font-technical">
              <div className="bg-card p-2 rounded border border-border">
                <div className="text-muted">Min</div>
                <div className="font-semibold accent-cyan">
                  {telemetryData.aggregatedStats.min.toFixed(2)}
                </div>
              </div>
              <div className="bg-card p-2 rounded border border-border">
                <div className="text-muted">Avg</div>
                <div className="font-semibold accent-cyan">
                  {telemetryData.aggregatedStats.avg.toFixed(2)}
                </div>
              </div>
              <div className="bg-card p-2 rounded border border-border">
                <div className="text-muted">Max</div>
                <div className="font-semibold accent-pink">
                  {telemetryData.aggregatedStats.max.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="bg-card p-2 rounded border border-border">
              <div className="text-xs text-muted font-technical">Sensor ID</div>
              <div className="font-mono text-xs text-foreground">
                {telemetryData.sensorId}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {telemetryData.readings.map((reading) => (
                <span
                  key={reading.metric}
                  className="text-xs font-technical px-2 py-1 rounded bg-card border border-border"
                >
                  {reading.metric}: {reading.value.toFixed(2)} {reading.unit}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
