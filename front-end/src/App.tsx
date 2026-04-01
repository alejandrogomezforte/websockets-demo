import { Routes, Route, Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { ConnectionStatusBadge } from "@/components/connection-status";
import { useWebSocket } from "@/hooks/use-websocket";
import { InboxPage } from "@/pages/inbox-page";
import { EmailDetailPage } from "@/pages/email-detail-page";
import { ComposePage } from "@/pages/compose-page";

function App() {
  const { emails, unreadCount, connectionStatus, onMessage } = useWebSocket();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-4 flex items-center justify-between">
        <Link to="/" className="text-2xl font-semibold hover:opacity-80">
          Inbox
        </Link>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Badge variant="destructive">
              {unreadCount} unread
            </Badge>
          )}
          <ConnectionStatusBadge status={connectionStatus} />
        </div>
      </header>
      <Routes>
        <Route path="/" element={<InboxPage emails={emails} />} />
        <Route
          path="/email/:id"
          element={<EmailDetailPage emails={emails} onMessage={onMessage} />}
        />
        <Route path="/compose" element={<ComposePage />} />
      </Routes>
    </div>
  );
}

export default App;
