import { CalendarDays, MapPin, Tag, User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES, LOCATIONS, PRIORITIES, STATUSES, issueInputSchema, updateIssue,
  type Category, type Issue, type Priority, type Status,
} from "@/lib/issues";
import { PriorityBadge, StatusBadge } from "./badges";

export function IssueDetailDialog({ issue, onOpenChange }: { issue: Issue | null; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={!!issue} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {issue && (
          <>
            <DialogHeader>
              <p className="text-xs font-semibold text-muted-foreground">{issue.id}</p>
              <DialogTitle className="text-xl">{issue.title}</DialogTitle>
              <DialogDescription className="sr-only">Issue details</DialogDescription>
              <div className="flex flex-wrap gap-2 pt-1"><StatusBadge status={issue.status} /><PriorityBadge priority={issue.priority} /></div>
            </DialogHeader>
            {issue.image && <img src={issue.image} alt="Reported issue" className="max-h-64 w-full rounded-xl object-cover" />}
            <p className="text-sm leading-relaxed text-muted-foreground">{issue.description}</p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                [Tag, "Category", issue.category],
                [MapPin, "Location", issue.location],
                [User, "Reported by", issue.reporter],
                [CalendarDays, "Reported", new Date(issue.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })],
              ].map(([Icon, k, v]) => {
                const I = Icon as typeof Tag;
                return (
                  <div key={k as string} className="rounded-xl bg-secondary p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><I className="size-3.5" />{k as string}</dt>
                    <dd className="mt-1 font-medium">{v as string}</dd>
                  </div>
                );
              })}
            </dl>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function EditIssueDialog({ issue, onOpenChange }: { issue: Issue | null; onOpenChange: (o: boolean) => void }) {
  const [form, setForm] = useState<Issue | null>(issue);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => { setForm(issue); setErrors({}); }, [issue]);

  function save() {
    if (!form) return;
    const r = issueInputSchema.safeParse(form);
    if (!r.success) {
      const e: Record<string, string> = {};
      r.error.issues.forEach((i) => { e[String(i.path[0])] = i.message; });
      setErrors(e);
      return;
    }
    try {
      updateIssue(form.id, { title: r.data.title, category: r.data.category, location: r.data.location, description: r.data.description, priority: r.data.priority, status: form.status });
      toast.success(`${form.id} updated`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  }

  return (
    <Dialog open={!!issue} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {issue?.id}</DialogTitle>
          <DialogDescription>Update the details maintenance teams see.</DialogDescription>
        </DialogHeader>
        {form && (
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="e-title">Title</Label>
              <Input id="e-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              {errors["title"] && <p className="text-xs text-destructive">{errors["title"]}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as Category })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Location</Label>
                <Select value={form.location} onValueChange={(v) => setForm({ ...form, location: v })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{LOCATIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Status })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="e-desc">Description</Label>
              <Textarea id="e-desc" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              {errors["description"] && <p className="text-xs text-destructive">{errors["description"]}</p>}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
