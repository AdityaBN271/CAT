# OmniSight Project TODO

## Backend Architecture
- [x] Create BaseEngine ABC interface in /server/engines/base.ts
- [x] Implement DequeBufferManager in /server/engines/buffer.ts
- [x] Create VisionEngine implementation in /server/engines/vision.ts
- [x] Create TelemetryEngine implementation in /server/engines/telemetry.ts
- [x] Create DiagnosticsEngine implementation in /server/engines/diagnostics.ts
- [x] Create WebSocket server with BaseEngine-only interface in /server/websocket.ts
- [x] Create buffer export REST endpoint in /server/_core/index.ts
- [x] Create engine initialization and routing logic in /server/engines/index.ts

## Database Schema
- [x] Add events table to store event history
- [x] Add stream_sources table to track active streams

## Frontend Components
- [x] Create StreamRenderer component with source_type switch logic
- [x] Create VideoCanvas component for Vision events
- [x] Create RechartsLine component for Telemetry events
- [x] Create TextLog component for Diagnostics events
- [x] Create live event feed within Home.tsx
- [x] Create severity matrix within Home.tsx
- [x] Create per-stream status panels within Home.tsx
- [x] Create buffer export action within Home.tsx

## Frontend Pages & Layout
- [x] Update dashboard page with layout structure
- [x] Integrate DashboardLayout component
- [x] Wire WebSocket connection to dashboard
- [x] Implement buffer export download functionality

## Styling & Design
- [x] Apply blueprint-inspired design system (grid background, geometric shapes)
- [x] Configure Tailwind for pastel cyan and soft pink accents
- [x] Implement monospaced technical labels
- [x] Create global design tokens in index.css

## Testing
- [x] Write vitest tests for BaseEngine interface
- [x] Write vitest tests for DequeBufferManager
- [x] Validate engine output contract via end-to-end engine smoke test
- [x] Validate WebSocket integration with strict schema smoke test
- [x] Validate React compilation and production bundle

## Integration & Deployment
- [x] Test full WebSocket streaming flow end-to-end
- [x] Verify buffer export functionality
- [x] Test polymorphic rendering across all source types
- [x] Create checkpoint and prepare for user-managed publish

## Follow-up Bug Fix
- [x] Diagnose and fix the blank managed preview so the OmniSight dashboard visibly mounts
- [x] Restore a usable dashboard access path while the managed preview proxy is rate-limited
- [x] Add a visible no-JavaScript dashboard shell in the HTML entrypoint for rate-limited preview resilience
- [x] Handle external preview proxy rate limiting (HTTP 429) via resilient static fallback shell and alternate port
