import { useMemo, useState } from "react";
import { Archive, ArchiveRestore, MailOpen, MailWarning } from "lucide-react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Email } from "@/types";
import { updateEmail } from "@/lib/api";

type SortKey = "from" | "timestamp" | "read";
type SortDir = "asc" | "desc";

interface EmailsTableProps {
  emails: Email[];
  selectedId?: number | null;
  isArchiveView?: boolean;
  onSelectEmail: (id: number) => void;
}

export function EmailsTable({ emails, selectedId, isArchiveView, onSelectEmail }: EmailsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sortedEmails = useMemo(() => {
    const sorted = [...emails].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "from") {
        cmp = a.from.localeCompare(b.from);
      } else if (sortKey === "timestamp") {
        cmp = a.timestamp.localeCompare(b.timestamp);
      } else if (sortKey === "read") {
        cmp = Number(a.read) - Number(b.read);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [emails, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return " \u2195";
    return sortDir === "asc" ? " \u2191" : " \u2193";
  }

  async function handleToggleArchive(e: React.MouseEvent, id: number) {
    e.stopPropagation();
    await updateEmail(id, { archived: !isArchiveView });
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
          <TableHead
            className="w-[200px] cursor-pointer select-none"
            onClick={() => handleSort("from")}
          >
            From{sortIndicator("from")}
          </TableHead>
          <TableHead>Subject</TableHead>
          <TableHead
            className="w-[160px] cursor-pointer select-none"
            onClick={() => handleSort("timestamp")}
          >
            Date{sortIndicator("timestamp")}
          </TableHead>
          <TableHead
            className="w-[80px] cursor-pointer select-none"
            onClick={() => handleSort("read")}
          >
            Status{sortIndicator("read")}
          </TableHead>
          <TableHead className="w-[100px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedEmails.map((email) => (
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
              <Tooltip>
                <TooltipTrigger>
                  {email.read ? (
                    <Badge variant="secondary" className="gap-1">
                      <MailOpen className="h-3 w-3" />
                      Read
                    </Badge>
                  ) : (
                    <Badge className="gap-1">
                      <MailWarning className="h-3 w-3" />
                      Unread
                    </Badge>
                  )}
                </TooltipTrigger>
                <TooltipContent>
                  {email.read ? "This email has been read" : "This email is unread"}
                </TooltipContent>
              </Tooltip>
            </TableCell>
            <TableCell>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => handleToggleArchive(e, email.id)}
                    >
                      {isArchiveView ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </Button>
                  }
                />
                <TooltipContent>
                  {isArchiveView ? "Unarchive this email" : "Archive this email"}
                </TooltipContent>
              </Tooltip>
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
