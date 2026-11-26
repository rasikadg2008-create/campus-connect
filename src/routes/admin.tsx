import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Eye, Pencil, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { EditIssueDialog, IssueDetailDialog } from "@/components/app/IssueDialogs";
import { IssueFilters, applyFilters, defaultFilters } from "@/components/app/IssueFilters";
import {
  NEXT_STATUS, PRIORITIES, STATUSES, TEAMS, computeStats, deleteIssue, resetDemoData, timeAgo, updateIssue, useIssuesState,
  type Issue, type Priority, type Status,
} from "@/lib/issues";
import { recommendPriority } from "@/lib/priority";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Management Panel — CampusPulse" },
      { name: "description", content: "Maintenance team panel to assign, prioritise and resolve campus issues with notes and history." },
      { property: "og:title", content: "Management Panel — CampusPulse" },
      { property: "og:description", content: "Assign teams, override priorities and resolve campus issues." },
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

function safe(fn: () => void, ok: string) {
  try { fn(); toast.success(ok); } catch (e) { toast.error(e instanceof Error ? e.message : "Update failed"); }
}

function ResolveDialog({ issue, onOpenChange }: { issue: Issue | null; onOpenChange: (o: boolean) => void }) {
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  return (
    <AlertDialog open={!!issue} onOpenChange={(o) => { if (!o) { setNote(""); setErr(""); } onOpenChange(o); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Resolve {issue?.id}?</AlertDialogTitle>
          <AlertDialogDescription>“{issue?.title}” will be marked Resolved. Add a note so the reporter knows what was done.</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="res-note">Resolution note *</Label>
          <Textarea id="res-note" rows={3} maxLength={300} placeholder="e.g. Replaced faulty switchboard and tested all sockets." value={note} onChange={(e) => { setNote(e.target.value); setErr(""); }} />
          {err && <p className="text-xs text-destructive">{err}</p>}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={(e) => {
            if (!issue) return;
            const n = note.trim();
            if (n.length < 5) { e.preventDefault(); setErr("Write at least 5 characters"); return; }
            safe(() => updateIssue(issue.id, { status: "Resolved", resolutionNote: n }, `Resolved: ${n}`), `${issue.id} resolved`);
            setNote("");
          }}><CheckCircle2 /> Confirm resolve</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function AdminPage() {
  const s = useIssuesState();
  const [filters, setFilters] = useState(defaultFilters);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Issue | null>(null);
  const [resolving, setResolving] = useState<Issue | null>(null);
  const issues = s.status === "ready" ? s.issues : [];
  const list = useMemo(() => applyFilters(issues, filters), [issues, filters]);
  const viewing = issues.find((i) => i.id === viewingId) ?? null;

  function setStatus(i: Issue, status: Status) {
    if (status === i.status) return;
    if (status === "Resolved") { setResolving(i); return; }
    safe(() => updateIssue(i.id, { status, ...(status !== "Resolved" ? { resolutionNote: "" } : {}) }), `${i.id} → ${status}`);
  }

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
      <PageHeader eyebrow="Maintenance" title="Management panel" text="Assign teams, set priorities, and resolve reports with notes." actions={resetBtn} />
      <div className="mb-5 flex gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm">
        <ShieldAlert className="size-5 shrink-0 text-warning" />
        <p><b>Demo prototype — not secured.</b> <span className="text-muted-foreground">There is no sign-in, so anyone with this link can open this panel. Changes are saved only in this browser. A real launch needs accounts with an admin role checked on the server.</span></p>
      </div>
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
                  <table className="w-full min-w-[1080px] text-sm">
                    <thead className="bg-secondary text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Issue</th>
                        <th className="px-4 py-3 font-semibold">Assigned to</th>
                        <th className="px-4 py-3 font-semibold">Priority</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Next step</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {list.map((i) => {
                        const next = NEXT_STATUS[i.status];
                        const rec = recommendPriority(i, s.issues, i.id);
                        return (
                          <tr key={i.id} className="transition-colors hover:bg-secondary/50" data-testid="admin-row">
                            <td className="max-w-xs px-4 py-3">
                              <p className="truncate font-medium">{i.title}</p>
                              <p className="text-xs text-muted-foreground">{i.id} · {i.category} · {i.location} · {timeAgo(i.createdAt)}</p>
                            </td>
                            <td className="px-4 py-3">
                              <Select value={i.assignee || "Unassigned"} onValueChange={(v) => safe(() => updateIssue(i.id, { assignee: v === "Unassigned" ? "" : v }, v === "Unassigned" ? "Unassigned" : `Assigned to ${v}`), `${i.id} assigned to ${v}`)}>
                                <SelectTrigger aria-label={`Assignee of ${i.id}`} className="w-40"><SelectValue /></SelectTrigger>
                                <SelectContent>{TEAMS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                              </Select>
                            </td>
                            <td className="px-4 py-3">
                              <Select value={i.priority} onValueChange={(v) => safe(() => updateIssue(i.id, { priority: v as Priority }, `Priority set to ${v}${v !== rec.priority ? ` (override of suggested ${rec.priority})` : ""}`), `${i.id} priority → ${v}`)}>
                                <SelectTrigger aria-label={`Priority of ${i.id}`} className="w-28"><SelectValue /></SelectTrigger>
                                <SelectContent>{PRIORITIES.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                              </Select>
                              <p className={cn("mt-1 text-[11px]", rec.priority === i.priority ? "text-muted-foreground" : "font-medium text-warning")} title={rec.summary}>
                                Suggested: {rec.priority}{rec.priority !== i.priority && " · overridden"}
                              </p>
                            </td>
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
                                <Button size="icon" variant="ghost" aria-label={`View ${i.id}`} onClick={() => setViewingId(i.id)}><Eye /></Button>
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
                                      <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        onClick={() => safe(() => deleteIssue(i.id), `${i.id} deleted`)}>Delete</AlertDialogAction>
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
      <IssueDetailDialog issue={viewing} onOpenChange={(o) => !o && setViewingId(null)} />
      <EditIssueDialog issue={editing} onOpenChange={(o) => !o && setEditing(null)} />
      <ResolveDialog issue={resolving} onOpenChange={(o) => !o && setResolving(null)} />
    </div>
  );
}
