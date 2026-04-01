import { useEffect, useRef, useState } from "react";
import type { Email } from "@/types";

export type ConnectionStatus = "connected" | "disconnected" | "reconnecting";

interface WebSocketMessage {
  type: string;
  emails?: Email[];
  archivedEmails?: Email[];
  unreadCount?: number;
}

interface UseWebSocketReturn {
  emails: Email[];
  archivedEmails: Email[];
  unreadCount: number;
  connectionStatus: ConnectionStatus;
}

const WS_URL = "ws://localhost:3000";
const MAX_BACKOFF = 30000;

export function useWebSocket(): UseWebSocketReturn {
  const [emails, setEmails] = useState<Email[]>([]);
  const [archivedEmails, setArchivedEmails] = useState<Email[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");

  const wsRef = useRef<WebSocket | null>(null);
  const backoffRef = useRef(1000);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let unmounted = false;

    function connect() {
      if (unmounted) return;

      setConnectionStatus("reconnecting");
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        backoffRef.current = 1000;
        setConnectionStatus("connected");
        console.log("[WS] Connected");
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const msg: WebSocketMessage = JSON.parse(event.data);

          if (msg.type === "emails_updated") {
            setEmails(msg.emails ?? []);
            setArchivedEmails(msg.archivedEmails ?? []);
            setUnreadCount(msg.unreadCount ?? 0);
          }
        } catch {
          console.error("[WS] Failed to parse message");
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnectionStatus("disconnected");
        console.log(
          `[WS] Disconnected. Reconnecting in ${backoffRef.current}ms...`
        );
        reconnectTimerRef.current = setTimeout(() => {
          backoffRef.current = Math.min(
            backoffRef.current * 2,
            MAX_BACKOFF
          );
          connect();
        }, backoffRef.current);
      };

      ws.onerror = () => {
        // onclose will fire after this, triggering reconnection
      };
    }

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return { emails, archivedEmails, unreadCount, connectionStatus };
}
