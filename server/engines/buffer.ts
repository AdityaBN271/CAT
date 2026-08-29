/**
 * DequeBufferManager
 *
 * Stores raw event data in a rolling 10-second memory window.
 * Provides methods to add events, query the buffer, and serialize to JSON.
 *
 * Uses a simple array-based deque (double-ended queue) with automatic
 * eviction of old events based on timestamp.
 */

import { StandardEvent } from "./base";

export interface BufferStats {
  totalEvents: number;
  oldestTimestamp: number | null;
  newestTimestamp: number | null;
  windowSizeMs: number;
}

/**
 * DequeBufferManager maintains a rolling 10-second window of events.
 * Events older than 10 seconds are automatically removed.
 */
export class DequeBufferManager {
  private buffer: StandardEvent[] = [];
  private readonly windowSizeMs: number = 10000; // 10 seconds

  constructor(windowSizeMs: number = 10000) {
    this.windowSizeMs = windowSizeMs;
  }

  /**
   * Add an event to the buffer.
   * Automatically evicts events older than the window size.
   */
  addEvent(event: StandardEvent): void {
    this.buffer.push(event);
    this.cleanup();
  }

  /**
   * Add multiple events to the buffer at once.
   */
  addEvents(events: StandardEvent[]): void {
    this.buffer.push(...events);
    this.cleanup();
  }

  /**
   * Get all events currently in the buffer.
   */
  getEvents(): StandardEvent[] {
    this.cleanup();
    return [...this.buffer];
  }

  /**
   * Get events filtered by source_type.
   */
  getEventsBySourceType(sourceType: string): StandardEvent[] {
    this.cleanup();
    return this.buffer.filter((e) => e.source_type === sourceType);
  }

  /**
   * Get events filtered by severity.
   */
  getEventsBySeverity(severity: string): StandardEvent[] {
    this.cleanup();
    return this.buffer.filter((e) => e.severity === severity);
  }

  /**
   * Get the most recent N events.
   */
  getLatestEvents(count: number): StandardEvent[] {
    this.cleanup();
    return this.buffer.slice(-count);
  }

  /**
   * Get events within a specific timestamp range.
   */
  getEventsByTimeRange(startMs: number, endMs: number): StandardEvent[] {
    this.cleanup();
    return this.buffer.filter(
      (e) => e.timestamp >= startMs && e.timestamp <= endMs
    );
  }

  /**
   * Clear all events from the buffer.
   */
  clear(): void {
    this.buffer = [];
  }

  /**
   * Get statistics about the current buffer state.
   */
  getStats(): BufferStats {
    this.cleanup();
    return {
      totalEvents: this.buffer.length,
      oldestTimestamp: this.buffer.length > 0 ? this.buffer[0]!.timestamp : null,
      newestTimestamp:
        this.buffer.length > 0
          ? this.buffer[this.buffer.length - 1]!.timestamp
          : null,
      windowSizeMs: this.windowSizeMs,
    };
  }

  /**
   * Serialize the entire buffer to JSON.
   * Used for exporting buffer contents on demand.
   */
  serializeToJSON(): string {
    this.cleanup();
    const data = {
      exportedAt: new Date().toISOString(),
      windowSizeMs: this.windowSizeMs,
      stats: this.getStats(),
      events: this.buffer,
    };
    return JSON.stringify(data, null, 2);
  }

  /**
   * Get the buffer as a plain object (for API responses).
   */
  toJSON() {
    this.cleanup();
    return {
      exportedAt: new Date().toISOString(),
      windowSizeMs: this.windowSizeMs,
      stats: this.getStats(),
      events: this.buffer,
    };
  }

  /**
   * Private: Remove events older than the window size.
   * Called automatically before any read operation.
   */
  private cleanup(): void {
    const now = Date.now();
    const cutoffTime = now - this.windowSizeMs;
    const initialLength = this.buffer.length;

    // Remove events older than the window
    this.buffer = this.buffer.filter((e) => e.timestamp > cutoffTime);

    if (this.buffer.length < initialLength) {
      console.log(
        `[DequeBufferManager] Evicted ${initialLength - this.buffer.length} old events`
      );
    }

  }
}
