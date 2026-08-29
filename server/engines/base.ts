export type SourceType = "vision" | "telemetry" | "diagnostics";

export interface StandardEvent {
  event_id: string;
  timestamp: number;
  source_type: string;
  severity: "info" | "warning" | "error" | "critical";
  headline: string;
  payload: Record<string, unknown>;
}

export interface EngineMetadata {
  engineId: string;
  sourceType: SourceType;
  [key: string]: unknown;
}

export abstract class BaseEngine {
  protected sourceType: SourceType;
  protected engineId: string;

  constructor(sourceType: SourceType, engineId: string) {
    this.sourceType = sourceType;
    this.engineId = engineId;
  }

  abstract initialize(): Promise<void>;
  abstract processData(rawData: unknown): Promise<StandardEvent>;
  abstract isHealthy(): Promise<boolean>;
  abstract shutdown(): Promise<void>;

  getEngineId(): string {
    return this.engineId;
  }

  getSourceType(): SourceType {
    return this.sourceType;
  }

  getMetadata(): EngineMetadata {
    return {
      engineId: this.engineId,
      sourceType: this.sourceType,
    };
  }
}
