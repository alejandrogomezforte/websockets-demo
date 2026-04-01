import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Archive, Inbox, Mail, MailPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ConnectionStatusBadge } from "@/components/connection-status";
import { useWebSocket } from "@/hooks/use-websocket";
import { EmailsTable } from "@/components/emails-table";
import { SidePanel } from "@/components/side-panel";
import { ComposeForm } from "@/components/compose-form";
import { EmailDetail } from "@/components/email-detail";

type ViewFilter = "inbox" | "archived";

function App() {
  const { emails, archivedEmails, unreadCount, connectionStatus, onMessage } =
    useWebSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewFilter, setViewFilter] = useState<ViewFilter>("inbox");

  const isComposing = searchParams.has("compose");
  const selectedEmailId = searchParams.get("email")
    ? Number(searchParams.get("email"))
    : null;
  const panelOpen = isComposing || selectedEmailId !== null;

  const isArchiveView = viewFilter === "archived";
  const displayedEmails = isArchiveView ? archivedEmails : emails;

  function openCompose() {
    setSearchParams({ compose: "" });
  }

  function openEmail(id: number) {
    setSearchParams({ email: String(id) });
  }

  function closePanel() {
    setSearchParams({});
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b px-6 py-4 flex items-center justify-between">
        <button
          onClick={closePanel}
          className="text-2xl font-semibold hover:opacity-80"
        >
          Inbox
        </button>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Tooltip>
              <TooltipTrigger>
                <Badge variant="destructive" className="gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {unreadCount}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>Unread emails</TooltipContent>
            </Tooltip>
          )}
          <ConnectionStatusBadge status={connectionStatus} />
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Inbox table — always visible */}
        <div
          className={`${panelOpen ? "md:w-1/2" : "w-full"} overflow-y-auto p-6 space-y-4`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 rounded-md border p-1">
              <Button
                variant={viewFilter === "inbox" ? "default" : "ghost"}
                size="sm"
                className="gap-1.5"
                onClick={() => setViewFilter("inbox")}
              >
                <Inbox className="h-4 w-4" />
                Inbox ({emails.length})
              </Button>
              <Button
                variant={viewFilter === "archived" ? "default" : "ghost"}
                size="sm"
                className="gap-1.5"
                onClick={() => setViewFilter("archived")}
              >
                <Archive className="h-4 w-4" />
                Archived ({archivedEmails.length})
              </Button>
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button onClick={openCompose} className="gap-1.5">
                    <MailPlus className="h-4 w-4" />
                    Compose
                  </Button>
                }
              />
              <TooltipContent>Write a new email</TooltipContent>
            </Tooltip>
          </div>
          <EmailsTable
            emails={displayedEmails}
            selectedId={selectedEmailId}
            isArchiveView={isArchiveView}
            onSelectEmail={openEmail}
          />
        </div>

        {/* Side panel */}
        <SidePanel open={panelOpen} onClose={closePanel}>
          {isComposing && <ComposeForm onClose={closePanel} />}
          {selectedEmailId !== null && (
            <EmailDetail
              emailId={selectedEmailId}
              emails={emails}
              onMessage={onMessage}
              onClose={closePanel}
            />
          )}
        </SidePanel>
      </div>
    </div>
  );
}

export default App;
