/**
 * Engine Registry and Initialization
 *
 * Centralized location for creating and managing engine instances.
 * The WebSocket loop uses this registry to access engines via the BaseEngine interface.
 */

import { BaseEngine, SourceType } from "./base";
import { VisionEngine } from "./vision";
import { TelemetryEngine } from "./telemetry";
import { DiagnosticsEngine } from "./diagnostics";

/**
 * EngineRegistry manages all active engine instances.
 * Provides factory methods and lifecycle management.
 */
export class EngineRegistry {
  private engines: Map<string, BaseEngine> = new Map();
  private enginesBySourceType: Map<SourceType, BaseEngine[]> = new Map();

  /**
   * Create and register an engine instance.
   * Returns the engine as a BaseEngine interface (no concrete type exposure).
   */
  async createEngine(
    sourceType: SourceType,
    engineId?: string
  ): Promise<BaseEngine> {
    let engine: BaseEngine;

    switch (sourceType) {
      case "vision":
        engine = new VisionEngine(engineId || `vision-${Date.now()}`);
        break;
      case "telemetry":
        engine = new TelemetryEngine(engineId || `telemetry-${Date.now()}`);
        break;
      case "diagnostics":
        engine = new DiagnosticsEngine(
          engineId || `diagnostics-${Date.now()}`
        );
        break;
      default:
        throw new Error(`Unknown source type: ${sourceType}`);
    }

    // Initialize the engine
    await engine.initialize();

    // Register in both maps
    this.engines.set(engine.getEngineId(), engine);

    if (!this.enginesBySourceType.has(sourceType)) {
      this.enginesBySourceType.set(sourceType, []);
    }
    this.enginesBySourceType.get(sourceType)!.push(engine);

    console.log(
      `[EngineRegistry] Registered engine: ${engine.getEngineId()} (${sourceType})`
    );

    return engine;
  }

  /**
   * Get an engine by ID.
   * Returns the BaseEngine interface.
   */
  getEngine(engineId: string): BaseEngine | undefined {
    return this.engines.get(engineId);
  }

  /**
   * Get all engines for a specific source type.
   */
  getEnginesBySourceType(sourceType: SourceType): BaseEngine[] {
    return this.enginesBySourceType.get(sourceType) || [];
  }

  /**
   * Get all registered engines.
   */
  getAllEngines(): BaseEngine[] {
    return Array.from(this.engines.values());
  }

  /**
   * Get the first healthy engine for a source type.
   * Useful for load balancing or failover.
   */
  async getHealthyEngine(sourceType: SourceType): Promise<BaseEngine | null> {
    const engines = this.getEnginesBySourceType(sourceType);

    for (const engine of engines) {
      if (await engine.isHealthy()) {
        return engine;
      }
    }

    return null;
  }

  /**
   * Unregister and shut down an engine.
   */
  async removeEngine(engineId: string): Promise<void> {
    const engine = this.engines.get(engineId);
    if (!engine) {
      throw new Error(`Engine not found: ${engineId}`);
    }

    await engine.shutdown();

    const sourceType = engine.getSourceType();
    this.engines.delete(engineId);

    const typeEngines = this.enginesBySourceType.get(sourceType);
    if (typeEngines) {
      const index = typeEngines.indexOf(engine);
      if (index > -1) {
        typeEngines.splice(index, 1);
      }
    }

    console.log(`[EngineRegistry] Unregistered engine: ${engineId}`);
  }

  /**
   * Shut down all engines and clear the registry.
   */
  async shutdown(): Promise<void> {
    console.log("[EngineRegistry] Shutting down all engines...");

    const engineIds = Array.from(this.engines.keys());
    for (const engineId of engineIds) {
      await this.removeEngine(engineId);
    }

    this.engines.clear();
    this.enginesBySourceType.clear();

    console.log("[EngineRegistry] All engines shut down");
  }

  /**
   * Get health status of all engines.
   */
  async getHealthStatus(): Promise<
    Record<string, { healthy: boolean; metadata: Record<string, unknown> }>
  > {
    const status: Record<
      string,
      { healthy: boolean; metadata: Record<string, unknown> }
    > = {};

    const engineIds = Array.from(this.engines.keys());
    for (const engineId of engineIds) {
      const engine = this.engines.get(engineId)!;
      status[engineId] = {
        healthy: await engine.isHealthy(),
        metadata: engine.getMetadata(),
      };
    }

    return status;
  }
}

// Global registry instance
let globalRegistry: EngineRegistry | null = null;

/**
 * Get or create the global engine registry.
 */
export function getEngineRegistry(): EngineRegistry {
  if (!globalRegistry) {
    globalRegistry = new EngineRegistry();
  }
  return globalRegistry;
}

/**
 * Initialize default engines for demonstration.
 */
export async function initializeDefaultEngines(): Promise<void> {
  const registry = getEngineRegistry();

  try {
    await registry.createEngine("vision");
    await registry.createEngine("telemetry");
    await registry.createEngine("diagnostics");
    console.log("[EngineRegistry] Default engines initialized");
  } catch (error) {
    console.error("[EngineRegistry] Failed to initialize default engines:", error);
    throw error;
  }
}
