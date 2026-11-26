import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Recommendation } from "@/lib/priority";
import type { Priority } from "@/lib/issues";
import { PriorityBadge } from "./badges";

export function SmartPriorityCard({ rec, ready, chosen, onUse, useLabel = "Use suggestion" }: { rec: Recommendation; ready: boolean; chosen?: Priority | string; onUse?: () => void; useLabel?: string }) {
  return (
    <div className="rounded-xl border bg-accent/40 p-4" data-testid="smart-priority">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Smart Priority Engine
          <span className="rounded-full border bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Demo · rule-based, not AI</span>
        </p>
        {ready && <PriorityBadge priority={rec.priority} />}
      </div>
      {!ready ? (
        <p className="mt-2 text-sm text-muted-foreground">Pick a category and location and describe the issue to get a suggested priority.</p>
      ) : (
        <>
          <p className="mt-2 text-sm">{rec.summary}</p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {rec.factors.map((f) => <li key={f.label}><b className="text-foreground">+{f.points} {f.label}:</b> {f.reason}</li>)}
          </ul>
          {onUse && chosen !== rec.priority && <Button type="button" size="sm" variant="secondary" className="mt-3" onClick={onUse}>{useLabel} ({rec.priority})</Button>}
        </>
      )}
    </div>
  );
}
