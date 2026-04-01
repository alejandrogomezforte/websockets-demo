import { useEffect, useRef } from "react";
import { Archive, ArchiveRestore, MailOpen, MailWarning } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { updateEmail } from "@/lib/api";
import type { Email } from "@/types";

interface EmailDetailProps {
  emailId: number;
  emails: Email[];
  archivedEmails: Email[];
  onClose: () => void;
}

export function EmailDetail({ emailId, emails, archivedEmails, onClose }: EmailDetailProps) {
  const markedAsReadRef = useRef<number | null>(null);

  // Derive email from WS state — no REST fetch
  const email =
    emails.find((e) => e.id === emailId) ??
    archivedEmails.find((e) => e.id === emailId) ??
    null;

  // Derive archive detection
  const wasArchivedByOther =
    !emails.some((e) => e.id === emailId) &&
    archivedEmails.some((e) => e.id === emailId);

  // Mark as read on open (still a REST mutation)
  useEffect(() => {
    if (email && !email.read && markedAsReadRef.current !== emailId) {
      markedAsReadRef.current = emailId;
      updateEmail(emailId, { read: true });
    }
  }, [email, emailId]);

  async function handleToggleArchive() {
    if (!email) return;
    await updateEmail(email.id, { archived: !email.archived });
    onClose();
  }

  if (!email) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">Email not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {wasArchivedByOther && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-4 flex items-center justify-between">
          <p className="text-sm text-destructive font-medium">
            This email has been archived by another user.
          </p>
          <Button variant="outline" size="sm" onClick={onClose}>
            Go to Inbox
          </Button>
        </div>
      )}

      {!wasArchivedByOther && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button variant="ghost" size="sm" onClick={handleToggleArchive} className="gap-1.5">
                {email.archived ? (
                  <><ArchiveRestore className="h-4 w-4" /> Unarchive</>
                ) : (
                  <><Archive className="h-4 w-4" /> Archive</>
                )}
              </Button>
            }
          />
          <TooltipContent>
            {email.archived ? "Unarchive this email" : "Archive this email"}
          </TooltipContent>
        </Tooltip>
      )}

      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">{email.subject}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={email.read ? "secondary" : "default"} className="gap-1">
              {email.read ? (
                <><MailOpen className="h-3 w-3" /> Read</>
              ) : (
                <><MailWarning className="h-3 w-3" /> Unread</>
              )}
            </Badge>
          </div>
        </div>

        <div className="text-sm text-muted-foreground space-y-1">
          <p>
            <span className="font-medium text-foreground">From:</span>{" "}
            {email.from}
          </p>
          <p>
            <span className="font-medium text-foreground">To:</span>{" "}
            {email.to}
          </p>
          <p>
            <span className="font-medium text-foreground">Date:</span>{" "}
            {new Date(email.timestamp).toLocaleString()}
          </p>
        </div>

        <div className="border-t pt-4">
          <p className="whitespace-pre-wrap">{email.body}</p>
        </div>
      </div>
    </div>
  );
}
