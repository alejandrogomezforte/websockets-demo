import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getEmail, updateEmail } from "@/lib/api";
import type { Email } from "@/types";

export function EmailDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState<Email | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getEmail(Number(id))
      .then((data) => {
        setEmail(data);
        if (!data.read) {
          updateEmail(data.id, { read: true }).then(setEmail);
        }
      })
      .catch(() => setError("Email not found"));
  }, [id]);

  async function handleArchive() {
    if (!email) return;
    await updateEmail(email.id, { archived: true });
    navigate("/");
  }

  if (error) {
    return (
      <div className="p-6 space-y-4">
        <p className="text-destructive">{error}</p>
        <Button variant="outline" asChild>
          <Link to="/">Back to Inbox</Link>
        </Button>
      </div>
    );
  }

  if (!email) {
    return <p className="text-muted-foreground p-6">Loading...</p>;
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to="/">Back to Inbox</Link>
        </Button>
        <Button variant="ghost" size="sm" onClick={handleArchive}>
          Archive
        </Button>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">{email.subject}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={email.read ? "secondary" : "default"}>
              {email.read ? "Read" : "Unread"}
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
