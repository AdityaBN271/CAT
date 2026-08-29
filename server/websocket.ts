/**
 * WebSocket Server
 *
 * Handles real-time streaming of events from engines to connected clients.
 * The core loop ONLY interacts with BaseEngine interface methods.
 * No direct coupling to specific engine implementations.
 */

import { Server as HTTPServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { getEngineRegistry } from "./engines";
import { DequeBufferManager } from "./engines/buffer";
import { StandardEvent } from "./engines/base";
import { nanoid } from "nanoid";

export interface WebSocketMessage {
  type: "subscribe" | "unsubscribe" | "ping" | "event";
  sourceType?: string;
  payload?: unknown;
}

/**
 * WebSocketManager handles all WebSocket connections and streaming.
 */
export class WebSocketManager {
  private wss: WebSocketServer;
  private bufferManager: DequeBufferManager;
  private activeSubscriptions: Map<WebSocket, Set<string>> = new Map();
  private streamingIntervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(httpServer: HTTPServer, bufferManager: DequeBufferManager) {
    this.wss = new WebSocketServer({ server: httpServer, path: "/ws/omnisight" });
    this.bufferManager = bufferManager;

    this.wss.on("connection", (ws: WebSocket) => this.handleConnection(ws));
    console.log("[WebSocketManager] Initialized");
  }

  /**
   * Handle new WebSocket connection.
   */
  private handleConnection(ws: WebSocket): void {
    const clientId = nanoid();
    console.log(`[WebSocketManager] Client connected: ${clientId}`);

    this.activeSubscriptions.set(ws, new Set());

    ws.on("message", (data: WebSocket.Data) => this.handleMessage(ws, clientId, data));
    ws.on("close", () => this.handleDisconnect(ws, clientId));
    ws.on("error", (error: Error) => {
      console.error(`[WebSocketManager] Client error (${clientId}):`, error);
    });

    // Send welcome message
    this.sendToClient(ws, {
      type: "welcome",
      clientId,
      timestamp: Date.now(),
    });
  }

  /**
   * Handle incoming WebSocket message.
   * Supports subscription management and ping/pong.
   */
  private handleMessage(
    ws: WebSocket,
    clientId: string,
    data: WebSocket.Data
  ): void {
    try {
      const message = JSON.parse(data.toString()) as WebSocketMessage;

      switch (message.type) {
        case "subscribe":
          this.handleSubscribe(ws, clientId, message.sourceType);
          break;
        case "unsubscribe":
          this.handleUnsubscribe(ws, clientId, message.sourceType);
          break;
        case "ping":
          this.sendToClient(ws, { type: "pong", timestamp: Date.now() });
          break;
        default:
          console.warn(
            `[WebSocketManager] Unknown message type: ${message.type}`
          );
      }
    } catch (error) {
      console.error(
        `[WebSocketManager] Failed to parse message from ${clientId}:`,
        error
      );
    }
  }

  /**
   * Handle subscription to a source type.
   * Starts streaming events from the corresponding engine.
   */
  private handleSubscribe(
    ws: WebSocket,
    clientId: string,
    sourceType?: string
  ): void {
    if (!sourceType) {
      this.sendToClient(ws, {
        type: "error",
        message: "sourceType is required for subscription",
      });
      return;
    }

    const subscriptions = this.activeSubscriptions.get(ws);
    if (!subscriptions) return;

    if (subscriptions.has(sourceType)) {
      this.sendToClient(ws, {
        type: "info",
        message: `Already subscribed to ${sourceType}`,
      });
      return;
    }

    subscriptions.add(sourceType);

    // Start streaming from this source type
    this.startStreaming(ws, sourceType, clientId);

    console.log(
      `[WebSocketManager] Client ${clientId} subscribed to ${sourceType}`
    );
    this.sendToClient(ws, {
      type: "subscribed",
      sourceType,
      timestamp: Date.now(),
    });
  }

  /**
   * Handle unsubscription from a source type.
   */
  private handleUnsubscribe(
    ws: WebSocket,
    clientId: string,
    sourceType?: string
  ): void {
    if (!sourceType) {
      this.sendToClient(ws, {
        type: "error",
        message: "sourceType is required for unsubscription",
      });
      return;
    }

    const subscriptions = this.activeSubscriptions.get(ws);
    if (!subscriptions) return;

    subscriptions.delete(sourceType);

    console.log(
      `[WebSocketManager] Client ${clientId} unsubscribed from ${sourceType}`
    );
    this.sendToClient(ws, {
      type: "unsubscribed",
      sourceType,
      timestamp: Date.now(),
    });
  }

  /**
   * Start streaming events from an engine.
   * The core loop: ONLY interacts with BaseEngine interface.
   */
  private startStreaming(ws: WebSocket, sourceType: string, clientId: string): void {
    // Check if already streaming to this client for this source type
    const streamKey = `${clientId}-${sourceType}`;
    if (this.streamingIntervals.has(streamKey)) {
      return;
    }

    const registry = getEngineRegistry();

    // Start an interval that pulls events from the engine
    const interval = setInterval(async () => {
      if (ws.readyState !== WebSocket.OPEN) {
        clearInterval(interval);
        this.streamingIntervals.delete(streamKey);
        return;
      }

      try {
        // Get a healthy engine for this source type
        // NOTE: We only interact with the BaseEngine interface here
        const engine = await registry.getHealthyEngine(sourceType as any);
        if (!engine) {
          console.warn(
            `[WebSocketManager] No healthy engine for ${sourceType}`
          );
          return;
        }

        // Process data through the engine (BaseEngine interface only)
        const rawData = { timestamp: Date.now(), sourceType };
        const event = await engine.processData(rawData);

        // Add to buffer
        this.bufferManager.addEvent(event);

        // Send to client
        this.sendToClient(ws, {
          type: "event",
          data: event,
        });
      } catch (error) {
        console.error(
          `[WebSocketManager] Error streaming ${sourceType}:`,
          error
        );
      }
    }, 1000); // Stream every 1 second

    this.streamingIntervals.set(streamKey, interval);
  }

  /**
   * Handle client disconnect.
   */
  private handleDisconnect(ws: WebSocket, clientId: string): void {
    console.log(`[WebSocketManager] Client disconnected: ${clientId}`);
    this.activeSubscriptions.delete(ws);

    // Clean up any streaming intervals for this client
    const keysToDelete: string[] = [];
    const intervalKeys = Array.from(this.streamingIntervals.keys());
    for (const key of intervalKeys) {
      if (key.startsWith(`${clientId}-`)) {
        const interval = this.streamingIntervals.get(key);
        if (interval) clearInterval(interval);
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach((key) => this.streamingIntervals.delete(key));
  }

  /**
   * Send a message to a specific client.
   */
  private sendToClient(ws: WebSocket, data: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  /**
   * Broadcast a message to all connected clients.
   */
  broadcastEvent(event: StandardEvent): void {
    const message = {
      type: "event",
      data: event,
    };

    this.wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  /**
   * Get current connection count.
   */
  getConnectionCount(): number {
    return this.wss.clients.size;
  }

  /**
   * Gracefully shut down the WebSocket server.
   */
  async shutdown(): Promise<void> {
    console.log("[WebSocketManager] Shutting down...");

    // Clear all streaming intervals
    const intervals = Array.from(this.streamingIntervals.values());
    for (const interval of intervals) {
      clearInterval(interval);
    }
    this.streamingIntervals.clear();

    // Close all client connections
    this.wss.clients.forEach((client: WebSocket) => {
      client.close();
    });

    // Close the server
    await new Promise<void>((resolve) => {
      this.wss.close(() => {
        console.log("[WebSocketManager] Shut down complete");
        resolve();
      });
    });
  }
}

/**
 * Initialize WebSocket server on an HTTP server.
 */
export function initializeWebSocket(
  httpServer: HTTPServer,
  bufferManager: DequeBufferManager
): WebSocketManager {
  return new WebSocketManager(httpServer, bufferManager);
}
