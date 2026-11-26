import { cn } from "@/lib/utils";
import type { Priority, Status } from "@/lib/issues";
import { CheckCircle2, Clock, Loader } from "lucide-react";

const statusStyle: Record<Status, string> = {
  Pending: "bg-warning-soft text-warning",
  "In Progress": "bg-info-soft text-info",
  Resolved: "bg-success-soft text-success",
};
const statusIcon = { Pending: Clock, "In Progress": Loader, Resolved: CheckCircle2 };

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const Icon = statusIcon[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", statusStyle[status], className)}>
      <Icon className="size-3" /> {status}
    </span>
  );
}

const prioStyle: Record<Priority, string> = {
  Low: "bg-muted text-muted-foreground",
  Medium: "bg-accent text-accent-foreground",
  High: "bg-warning-soft text-warning",
  Critical: "bg-danger-soft text-destructive",
};
export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", prioStyle[priority])}>
      <span className="size-1.5 rounded-full bg-current" /> {priority}
    </span>
  );
}
