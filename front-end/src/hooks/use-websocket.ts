import { useEffect, useRef, useState, useCallback } from "react";
import type { Email } from "@/types";

export type ConnectionStatus = "connected" | "disconnected" | "reconnecting";

interface WebSocketMessage {
  type: string;
  emails?: Email[];
  archivedEmails?: Email[];
  unreadCount?: number;
  clientId?: string;
  emailId?: number;
  message?: string;
}

type MessageHandler = (msg: WebSocketMessage) => void;

interface UseWebSocketReturn {
  emails: Email[];
  archivedEmails: Email[];
  unreadCount: number;
  connectionStatus: ConnectionStatus;
  onMessage: (handler: MessageHandler) => () => void;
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
  const handlersRef = useRef<Set<MessageHandler>>(new Set());

  const onMessage = useCallback((handler: MessageHandler) => {
    handlersRef.current.add(handler);
    return () => {
      handlersRef.current.delete(handler);
    };
  }, []);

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

          // Notify all registered handlers
          handlersRef.current.forEach((handler) => handler(msg));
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

  return { emails, archivedEmails, unreadCount, connectionStatus, onMessage };
}
