import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { getEngineRegistry } from "./engines";
import { DequeBufferManager } from "./engines/buffer";

// Global buffer manager instance (shared across all connections)
let globalBufferManager: DequeBufferManager | null = null;

export function getBufferManager(): DequeBufferManager {
  if (!globalBufferManager) {
    globalBufferManager = new DequeBufferManager(10000); // 10-second window
  }
  return globalBufferManager;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Buffer management endpoints
  buffer: router({
    /**
     * Get current buffer statistics.
     */
    getStats: publicProcedure.query(() => {
      const buffer = getBufferManager();
      return buffer.getStats();
    }),

    /**
     * Get all events currently in the buffer.
     */
    getEvents: publicProcedure.query(() => {
      const buffer = getBufferManager();
      return buffer.getEvents();
    }),

    /**
     * Get events filtered by source type.
     */
    getEventsBySourceType: publicProcedure
      .input((val: unknown) => {
        const input = val as Record<string, unknown>;
        return input.sourceType as string;
      })
      .query(({ input }) => {
        const buffer = getBufferManager();
        return buffer.getEventsBySourceType(input);
      }),

    /**
     * Get events filtered by severity.
     */
    getEventsBySeverity: publicProcedure
      .input((val: unknown) => {
        const input = val as Record<string, unknown>;
        return input.severity as string;
      })
      .query(({ input }) => {
        const buffer = getBufferManager();
        return buffer.getEventsBySeverity(input);
      }),

    /**
     * Get the most recent N events.
     */
    getLatestEvents: publicProcedure
      .input((val: unknown) => {
        const input = val as Record<string, unknown>;
        return input.count as number;
      })
      .query(({ input }) => {
        const buffer = getBufferManager();
        return buffer.getLatestEvents(input);
      }),

    /**
     * Export buffer contents as JSON object.
     */
    exportBuffer: publicProcedure.query(() => {
      const buffer = getBufferManager();
      return buffer.toJSON();
    }),

    /**
     * Clear all events from the buffer.
     */
    clearBuffer: publicProcedure.mutation(() => {
      const buffer = getBufferManager();
      buffer.clear();
      return { success: true };
    }),
  }),

  // Engine management endpoints
  engines: router({
    /**
     * Get health status of all engines.
     */
    getHealthStatus: publicProcedure.query(async () => {
      const registry = getEngineRegistry();
      return registry.getHealthStatus();
    }),

    /**
     * Get metadata for all engines.
     */
    getEngineMetadata: publicProcedure.query(() => {
      const registry = getEngineRegistry();
      const engines = registry.getAllEngines();
      return engines.map((engine) => ({
        engineId: engine.getEngineId(),
        sourceType: engine.getSourceType(),
        metadata: engine.getMetadata(),
      }));
    }),

    /**
     * Get list of all registered engines.
     */
    listEngines: publicProcedure.query(() => {
      const registry = getEngineRegistry();
      const engines = registry.getAllEngines();
      return engines.map((engine) => ({
        engineId: engine.getEngineId(),
        sourceType: engine.getSourceType(),
      }));
    }),
  }),
});

export type AppRouter = typeof appRouter;
