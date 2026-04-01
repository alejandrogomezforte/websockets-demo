import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Email } from "@/types";
import { updateEmail } from "@/lib/api";

interface EmailsTableProps {
  emails: Email[];
  selectedId?: number | null;
  onSelectEmail: (id: number) => void;
}

export function EmailsTable({ emails, selectedId, onSelectEmail }: EmailsTableProps) {
  async function handleArchive(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    await updateEmail(id, { archived: true });
  }

  function formatTimestamp(ts: string) {
    return new Date(ts).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[200px]">From</TableHead>
          <TableHead>Subject</TableHead>
          <TableHead className="w-[160px]">Date</TableHead>
          <TableHead className="w-[80px]">Status</TableHead>
          <TableHead className="w-[100px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {emails.map((email) => (
          <TableRow
            key={email.id}
            className={`cursor-pointer ${selectedId === email.id ? "bg-muted" : ""}`}
            onClick={() => onSelectEmail(email.id)}
          >
            <TableCell className={email.read ? "" : "font-semibold"}>
              {email.from}
            </TableCell>
            <TableCell className={email.read ? "" : "font-semibold"}>
              {email.subject}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatTimestamp(email.timestamp)}
            </TableCell>
            <TableCell>
              {email.read ? (
                <Badge variant="secondary">Read</Badge>
              ) : (
                <Badge>Unread</Badge>
              )}
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => handleArchive(e, email.id)}
              >
                Archive
              </Button>
            </TableCell>
          </TableRow>
        ))}
        {emails.length === 0 && (
          <TableRow>
            <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
              No emails to display.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
