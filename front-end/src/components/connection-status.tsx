import { Badge } from "@/components/ui/badge";
import type { ConnectionStatus } from "@/hooks/use-websocket";

const statusConfig: Record<
  ConnectionStatus,
  { label: string; variant: "default" | "secondary" | "destructive"; dot: string }
> = {
  connected: { label: "Connected", variant: "default", dot: "bg-green-500" },
  disconnected: { label: "Disconnected", variant: "destructive", dot: "bg-red-500" },
  reconnecting: { label: "Reconnecting...", variant: "secondary", dot: "bg-yellow-500" },
};

interface ConnectionStatusProps {
  status: ConnectionStatus;
}

export function ConnectionStatusBadge({ status }: ConnectionStatusProps) {
  const config = statusConfig[status];

  return (
    <Badge variant={config.variant} className="gap-1.5">
      <span className={`inline-block h-2 w-2 rounded-full ${config.dot}`} />
      {config.label}
    </Badge>
  );
}
