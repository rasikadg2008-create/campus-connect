import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Eye, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/PageHeader";
import { PriorityBadge } from "@/components/app/badges";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { EditIssueDialog, IssueDetailDialog } from "@/components/app/IssueDialogs";
import { IssueFilters, applyFilters, defaultFilters } from "@/components/app/IssueFilters";
import {
  NEXT_STATUS, STATUSES, computeStats, deleteIssue, resetDemoData, timeAgo, updateIssue, useIssuesState,
  type Issue, type Status,
} from "@/lib/issues";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Management Panel — CampusPulse" },
      { name: "description", content: "Maintenance team panel to update status, edit and resolve campus issues." },
      { property: "og:title", content: "Management Panel — CampusPulse" },
      { property: "og:description", content: "Move issues from Pending to In Progress to Resolved." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

const statusTone: Record<Status, string> = {
  Pending: "bg-warning-soft text-warning border-transparent",
  "In Progress": "bg-info-soft text-info border-transparent",
  Resolved: "bg-success-soft text-success border-transparent",
};

function setStatus(i: Issue, status: Status) {
  if (status === i.status) return;
  try { updateIssue(i.id, { status }); toast.success(`${i.id} → ${status}`); }
  catch (e) { toast.error(e instanceof Error ? e.message : "Update failed"); }
}

function AdminPage() {
  const s = useIssuesState();
  const [filters, setFilters] = useState(defaultFilters);
  const [viewing, setViewing] = useState<Issue | null>(null);
  const [editing, setEditing] = useState<Issue | null>(null);
  const list = useMemo(() => (s.status === "ready" ? applyFilters(s.issues, filters) : []), [s, filters]);

  const resetBtn = (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="outline"><RotateCcw /> Reset demo data</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all demo data?</AlertDialogTitle>
          <AlertDialogDescription>This replaces every report in this browser with the original sample data. New reports and status changes will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => { resetDemoData(); setFilters(defaultFilters); toast.success("Demo data restored"); }}>Reset</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Maintenance" title="Management panel" text="Triage reports, move them through the workflow and keep details accurate." actions={resetBtn} />
      {s.status === "loading" && <LoadingState rows={4} />}
      {s.status === "error" && <ErrorState message={s.message} />}
      {s.status === "ready" && (() => {
        const st = computeStats(s.issues);
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {([["Total", st.total, "all"], ["Pending", st.pending, "Pending"], ["In Progress", st.inProgress, "In Progress"], ["Resolved", st.resolved, "Resolved"]] as const).map(([k, v, f]) => (
                <button key={k} onClick={() => setFilters({ ...filters, status: f })}
                  className={cn("rounded-xl border bg-card p-4 text-left shadow-card transition-colors hover:border-primary/40", filters.status === f && "border-primary ring-2 ring-primary/15")}>
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className="font-display text-2xl font-bold" data-testid={`admin-stat-${f}`}>{v}</p>
                </button>
              ))}
            </div>
            <IssueFilters value={filters} onChange={setFilters} />
            {list.length === 0 ? (
              <EmptyState title="Nothing to manage here" text={s.issues.length ? "No issues match these filters." : "There are no reports. Reset demo data to load samples."}
                action={s.issues.length ? <Button variant="outline" onClick={() => setFilters(defaultFilters)}>Clear filters</Button> : resetBtn} />
            ) : (
              <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-sm">
                    <thead className="bg-secondary text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Issue</th>
                        <th className="px-4 py-3 font-semibold">Location</th>
                        <th className="px-4 py-3 font-semibold">Priority</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Next step</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {list.map((i) => {
                        const next = NEXT_STATUS[i.status];
                        return (
                          <tr key={i.id} className="transition-colors hover:bg-secondary/50" data-testid="admin-row">
                            <td className="max-w-xs px-4 py-3">
                              <p className="truncate font-medium">{i.title}</p>
                              <p className="text-xs text-muted-foreground">{i.id} · {i.category} · {timeAgo(i.createdAt)}</p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{i.location}</td>
                            <td className="px-4 py-3"><PriorityBadge priority={i.priority} /></td>
                            <td className="px-4 py-3">
                              <Select value={i.status} onValueChange={(v) => setStatus(i, v as Status)}>
                                <SelectTrigger aria-label={`Status of ${i.id}`} className={cn("w-36 font-semibold", statusTone[i.status])}><SelectValue /></SelectTrigger>
                                <SelectContent>{STATUSES.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                              </Select>
                            </td>
                            <td className="px-4 py-3">
                              {next ? (
                                <Button size="sm" variant="secondary" onClick={() => setStatus(i, next)}>
                                  {next === "In Progress" ? "Start work" : "Mark resolved"} <ArrowRight />
                                </Button>
                              ) : <span className="text-xs font-medium text-success">Completed</span>}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1">
                                <Button size="icon" variant="ghost" aria-label={`View ${i.id}`} onClick={() => setViewing(i)}><Eye /></Button>
                                <Button size="icon" variant="ghost" aria-label={`Edit ${i.id}`} onClick={() => setEditing(i)}><Pencil /></Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild><Button size="icon" variant="ghost" aria-label={`Delete ${i.id}`} className="text-destructive hover:text-destructive"><Trash2 /></Button></AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete {i.id}?</AlertDialogTitle>
                                      <AlertDialogDescription>“{i.title}” will be permanently removed.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => { deleteIssue(i.id); toast.success(`${i.id} deleted`); }}>Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}
      <IssueDetailDialog issue={viewing} onOpenChange={(o) => !o && setViewing(null)} />
      <EditIssueDialog issue={editing} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}
