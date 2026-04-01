import { Button } from "@/components/ui/button";

interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function SidePanel({ open, onClose, children }: SidePanelProps) {
  if (!open) return null;

  return (
    <div className="w-full md:w-1/2 border-t md:border-t-0 md:border-l min-h-0 overflow-y-auto">
      <div className="flex justify-end p-2">
        <Button variant="ghost" size="sm" onClick={onClose}>
          ✕
        </Button>
      </div>
      <div className="px-6 pb-6">{children}</div>
    </div>
  );
}
