import { useEffect, useRef, useState, useCallback } from "react";
import type { Email } from "@/types";

export type ConnectionStatus = "connected" | "disconnected" | "reconnecting";

interface WebSocketMessage {
  type: string;
  seq?: number;
  emails?: Email[];
  archivedEmails?: Email[];
  unreadCount?: number;
  email?: Email;
}

interface UseWebSocketReturn {
  emails: Email[];
  archivedEmails: Email[];
  unreadCount: number;
  connectionStatus: ConnectionStatus;
}

const WS_BASE = "ws://localhost:3000";
const MAX_BACKOFF = 30000;

function upsert(list: Email[], email: Email): Email[] {
  const exists = list.some((e) => e.id === email.id);
  return exists
    ? list.map((e) => (e.id === email.id ? email : e))
    : [...list, email];
}

function remove(list: Email[], id: number): Email[] {
  return list.filter((e) => e.id !== id);
}

export function useWebSocket(token: string): UseWebSocketReturn {
  const [emails, setEmails] = useState<Email[]>([]);
  const [archivedEmails, setArchivedEmails] = useState<Email[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");

  const wsRef = useRef<WebSocket | null>(null);
  const backoffRef = useRef(1000);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSeqRef = useRef<number | null>(null);

  const recalcUnread = useCallback(() => {
    setEmails((prev) => {
      setUnreadCount(prev.filter((e) => !e.read).length);
      return prev;
    });
  }, []);

  useEffect(() => {
    let unmounted = false;

    function connect() {
      if (unmounted) return;

      setConnectionStatus("reconnecting");
      lastSeqRef.current = null;
      const ws = new WebSocket(`${WS_BASE}?token=${token}`);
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

          // Sync messages reset the sequence tracker
          if (msg.type === "emails_sync") {
            lastSeqRef.current = msg.seq ?? null;
            setEmails(msg.emails ?? []);
            setArchivedEmails(msg.archivedEmails ?? []);
            setUnreadCount(msg.unreadCount ?? 0);
            return;
          }

          // For delta messages, check sequence continuity
          if (msg.seq != null && lastSeqRef.current != null) {
            if (msg.seq !== lastSeqRef.current + 1) {
              console.warn(
                `[WS] Sequence gap detected: expected ${lastSeqRef.current + 1}, got ${msg.seq}. Requesting re-sync.`
              );
              ws.send(JSON.stringify({ type: "get_emails" }));
              return;
            }
          }
          if (msg.seq != null) {
            lastSeqRef.current = msg.seq;
          }

          // Apply deltas
          switch (msg.type) {
            case "email_created":
              if (msg.email) {
                setEmails((prev) => [...prev, msg.email!]);
                recalcUnread();
              }
              break;

            case "email_updated":
              if (msg.email) {
                const updated = msg.email;
                if (updated.archived) {
                  setEmails((prev) => remove(prev, updated.id));
                  setArchivedEmails((prev) => upsert(prev, updated));
                } else {
                  setArchivedEmails((prev) => remove(prev, updated.id));
                  setEmails((prev) => upsert(prev, updated));
                }
                recalcUnread();
              }
              break;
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
  }, [token, recalcUnread]);

  return { emails, archivedEmails, unreadCount, connectionStatus };
}
