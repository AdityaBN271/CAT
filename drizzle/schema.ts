import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Stream sources table to track active data sources.
 * Each source represents a unique data producer (sensor, camera, log stream, etc.).
 */
export const streamSources = mysqlTable("stream_sources", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: varchar("sourceId", { length: 128 }).notNull().unique(),
  sourceType: mysqlEnum("sourceType", ["vision", "telemetry", "diagnostics"]).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  isActive: mysqlEnum("isActive", ["true", "false"]).default("true").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StreamSource = typeof streamSources.$inferSelect;
export type InsertStreamSource = typeof streamSources.$inferInsert;

/**
 * Events table to store historical event data.
 * Stores the strict JSON schema: { event_id, timestamp, source_type, severity, headline, payload }
 */
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  eventId: varchar("eventId", { length: 128 }).notNull().unique(),
  timestamp: timestamp("timestamp").notNull(),
  sourceType: mysqlEnum("sourceType", ["vision", "telemetry", "diagnostics"]).notNull(),
  severity: mysqlEnum("severity", ["info", "warning", "error", "critical"]).notNull(),
  headline: varchar("headline", { length: 512 }).notNull(),
  payload: json("payload").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;
