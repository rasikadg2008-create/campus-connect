import { Activity } from "lucide-react";
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-display text-lg font-bold">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><Activity className="size-4.5" /></span>
      <span className={inverted ? "text-navy-foreground" : "text-foreground"}>Campus<span className="text-primary">Pulse</span></span>
    </span>
  );
}
