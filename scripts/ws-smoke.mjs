import WebSocket from "ws";

const socket = new WebSocket("ws://127.0.0.1:3000/ws/omnisight");
const requiredFields = ["event_id", "timestamp", "source_type", "severity", "headline", "payload"];
const received = new Map();
let failed = false;

const timeout = setTimeout(() => {
  console.error("Timed out waiting for events", [...received.keys()]);
  socket.close();
  process.exit(1);
}, 6000);

socket.on("open", () => {
  for (const sourceType of ["vision", "telemetry", "diagnostics"]) {
    socket.send(JSON.stringify({ type: "subscribe", sourceType }));
  }
});

socket.on("message", (raw) => {
  const message = JSON.parse(raw.toString());
  if (message.type !== "event") return;
  const event = message.data;
  const fields = Object.keys(event).sort();
  if (JSON.stringify(fields) !== JSON.stringify([...requiredFields].sort())) {
    console.error("Invalid schema", fields);
    failed = true;
    return;
  }
  received.set(event.source_type, event);
  if (received.size === 3) {
    clearTimeout(timeout);
    console.log(JSON.stringify({ received: [...received.keys()], eventCount: received.size }));
    socket.close();
    process.exit(failed ? 1 : 0);
  }
});

socket.on("error", (error) => {
  clearTimeout(timeout);
  console.error(error.message);
  process.exit(1);
});
