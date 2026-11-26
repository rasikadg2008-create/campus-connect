import { createFileRoute, Link } from "@tanstack/react-router";
import { ImageIcon, MapPin, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { PriorityBadge, StatusBadge } from "@/components/app/badges";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { IssueDetailDialog } from "@/components/app/IssueDialogs";
import { IssueFilters, applyFilters, defaultFilters } from "@/components/app/IssueFilters";
import { timeAgo, useIssuesState, type Issue } from "@/lib/issues";

export const Route = createFileRoute("/issues")({
  head: () => ({
    meta: [
      { title: "All Issues — CampusPulse" },
      { name: "description", content: "Browse, search and filter every reported campus issue and its status." },
      { property: "og:title", content: "All Issues — CampusPulse" },
      { property: "og:description", content: "Search and filter reported campus issues by category and status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IssuesPage,
});

function IssuesPage() {
  const s = useIssuesState();
  const [filters, setFilters] = useState(defaultFilters);
  const [selected, setSelected] = useState<Issue | null>(null);
  const list = useMemo(() => (s.status === "ready" ? applyFilters(s.issues, filters) : []), [s, filters]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Reports" title="All issues" text="Every report from across campus, with its current status."
        actions={<Button asChild><Link to="/report"><Plus /> Report issue</Link></Button>} />
      {s.status === "loading" && <LoadingState rows={2} />}
      {s.status === "error" && <ErrorState message={s.message} />}
      {s.status === "ready" && (
        <div className="space-y-5">
          <IssueFilters value={filters} onChange={setFilters} />
          <p className="text-sm text-muted-foreground" aria-live="polite">Showing <b className="text-foreground">{list.length}</b> of {s.issues.length} issues</p>
          {list.length === 0 ? (
            <EmptyState title="No matching issues" text="Try a different search or clear your filters."
              action={<Button variant="outline" onClick={() => setFilters(defaultFilters)}>Clear filters</Button>} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((i) => (
                <button key={i.id} onClick={() => setSelected(i)} data-testid="issue-card"
                  className="group flex flex-col rounded-2xl border bg-card p-5 text-left shadow-card card-hover">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">{i.id} · {i.category}</span>
                    <StatusBadge status={i.status} />
                  </div>
                  <h3 className="mt-3 line-clamp-2 font-semibold group-hover:text-primary">{i.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{i.description}</p>
                  <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="size-3" />{i.location}</span>
                    <span className="flex items-center gap-2">{i.image && <ImageIcon className="size-3.5" />}{timeAgo(i.createdAt)}</span>
                  </div>
                  <div className="mt-3"><PriorityBadge priority={i.priority} /></div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <IssueDetailDialog issue={selected} onOpenChange={(o) => !o && setSelected(null)} />
    </div>
  );
}
