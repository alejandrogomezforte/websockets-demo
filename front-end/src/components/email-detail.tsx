import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, MailOpen, MailWarning } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getEmail, updateEmail } from "@/lib/api";
import type { Email } from "@/types";

interface EmailDetailProps {
  emailId: number;
  emails: Email[];
  onMessage: (handler: (msg: { type: string; emailId?: number }) => void) => () => void;
  onClose: () => void;
}

export function EmailDetail({ emailId, emails, onMessage, onClose }: EmailDetailProps) {
  const [email, setEmail] = useState<Email | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [archivedBanner, setArchivedBanner] = useState(false);

  // Fetch email and mark as read
  useEffect(() => {
    setEmail(null);
    setError(null);
    setArchivedBanner(false);

    getEmail(emailId)
      .then((data) => {
        setEmail(data);
        if (!data.read) {
          updateEmail(data.id, { read: true }).then(setEmail);
        }
      })
      .catch(() => setError("Email not found"));
  }, [emailId]);

  // Listen for archive events targeting this email
  useEffect(() => {
    const unsubscribe = onMessage((msg) => {
      if (msg.type === "email_archived" && msg.emailId === emailId) {
        setArchivedBanner(true);
      }
      if (msg.type === "emails_updated") {
        const stillExists = emails.some((e) => e.id === emailId);
        if (!stillExists && email && !archivedBanner) {
          setArchivedBanner(true);
        }
      }
    });

    return unsubscribe;
  }, [emailId, onMessage, emails, email, archivedBanner]);

  async function handleToggleArchive() {
    if (!email) return;
    await updateEmail(email.id, { archived: !email.archived });
    onClose();
  }

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  if (!email) {
    return <p className="text-muted-foreground">Loading...</p>;
  }

  return (
    <div className="space-y-6">
      {archivedBanner && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-4 flex items-center justify-between">
          <p className="text-sm text-destructive font-medium">
            This email has been archived by another user.
          </p>
          <Button variant="outline" size="sm" onClick={onClose}>
            Go to Inbox
          </Button>
        </div>
      )}

      {!archivedBanner && (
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
