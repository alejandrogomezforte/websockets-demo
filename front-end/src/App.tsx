import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { healthCheck } from "@/lib/api";

function App() {
  const [status, setStatus] = useState<"checking" | "ok" | "error">(
    "checking"
  );

  useEffect(() => {
    healthCheck()
      .then(() => setStatus("ok"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <Badge variant={status === "ok" ? "default" : "destructive"}>
          {status === "checking"
            ? "Connecting..."
            : status === "ok"
              ? "API Connected"
              : "API Disconnected"}
        </Badge>
      </header>
      <main className="p-6">
        <p className="text-muted-foreground">
          Email app ready. CRUD operations coming in Phase 2.
        </p>
      </main>
    </div>
  );
}

export default App;
