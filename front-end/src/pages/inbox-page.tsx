import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmailsTable } from "@/components/emails-table";
import { getEmails } from "@/lib/api";
import type { Email } from "@/types";

export function InboxPage() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEmails = useCallback(async () => {
    try {
      const data = await getEmails();
      setEmails(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  if (loading) {
    return <p className="text-muted-foreground p-6">Loading emails...</p>;
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">
          {emails.length} email{emails.length !== 1 && "s"}
        </h2>
        <Button asChild>
          <Link to="/compose">Compose</Link>
        </Button>
      </div>
      <EmailsTable emails={emails} onArchive={fetchEmails} />
    </div>
  );
}
