import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmailsTable } from "@/components/emails-table";
import type { Email } from "@/types";

interface InboxPageProps {
  emails: Email[];
}

export function InboxPage({ emails }: InboxPageProps) {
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
      <EmailsTable emails={emails} />
    </div>
  );
}
