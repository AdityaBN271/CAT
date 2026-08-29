import { useCallback, useEffect, useRef, useState } from "react";
import {
  EventSeverity,
  MAX_FEED_EVENTS,
  SourceType,
  STREAM_TYPES,
  StandardEvent,
  WebSocketInboundMessage,
  getWebSocketUrl,
  isStandardEvent,
  makePingMessage,
  makeSubscribeMessage,
  mergeEvent,
} from "@/lib/omnisight";

export type SocketStatus = "connecting" | "live" | "offline" | "error";

export interface UseOmniSightSocketResult {
  events: StandardEvent[];
  status: SocketStatus;
  connected: boolean;
  lastMessageAt: number | null;
  errorMessage: string | null;
  reconnect: () => void;
  clearEvents: () => void;
}

export function useOmniSightSocket(): UseOmniSightSocketResult {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(true);
  const [events, setEvents] = useState<StandardEvent[]>([]);
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const [lastMessageAt, setLastMessageAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reconnectKey, forceReconnect] = useState(0);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
    if (heartbeatTimerRef.current !== null) window.clearInterval(heartbeatTimerRef.current);
    reconnectTimerRef.current = null;
    heartbeatTimerRef.current = null;
  }, []);

  const clearEvents = useCallback(() => setEvents([]), []);

  const connect = useCallback(() => {
    clearTimers();
    socketRef.current?.close();
    setStatus("connecting");
    setErrorMessage(null);

    const socket = new WebSocket(getWebSocketUrl());
    socketRef.current = socket;

    socket.onopen = () => {
      setStatus("live");
      setErrorMessage(null);
      STREAM_TYPES.forEach((sourceType: SourceType) => socket.send(makeSubscribeMessage(sourceType)));
      heartbeatTimerRef.current = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) socket.send(makePingMessage());
      }, 15000);
    };

    socket.onmessage = (message) => {
      try {
        const inbound = JSON.parse(message.data) as WebSocketInboundMessage;
        if (inbound.type === "event" && isStandardEvent(inbound.data)) {
          setEvents((current) => mergeEvent(current, inbound.data).slice(0, MAX_FEED_EVENTS));
          setLastMessageAt(Date.now());
        }
      } catch {
        setErrorMessage("Received an invalid WebSocket message");
      }
    };

    socket.onerror = () => {
      setStatus("error");
      setErrorMessage("Unable to reach the shared WebSocket endpoint");
    };

    socket.onclose = () => {
      clearTimers();
      setStatus("offline");
      if (shouldReconnectRef.current) {
        reconnectTimerRef.current = window.setTimeout(connect, 2000);
      }
    };
  }, [clearTimers]);

  const reconnect = useCallback(() => {
    forceReconnect((value) => value + 1);
  }, []);

  useEffect(() => {
    shouldReconnectRef.current = true;
    connect();
    return () => {
      shouldReconnectRef.current = false;
      clearTimers();
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [clearTimers, connect, reconnect, reconnectKey]);

  return {
    events,
    status,
    connected: status === "live",
    lastMessageAt,
    errorMessage,
    reconnect,
    clearEvents,
  };
}

export function getSeverityCount(events: StandardEvent[], severity: EventSeverity): number {
  return events.filter((event) => event.severity === severity).length;
}

export function getSourceCount(events: StandardEvent[], sourceType: SourceType): number {
  return events.filter((event) => event.source_type === sourceType).length;
}
