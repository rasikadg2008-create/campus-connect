import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Copy, ImagePlus, Loader2, Send, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { CATEGORIES, LOCATIONS, PRIORITIES, createIssue, issueInputSchema, useIssuesState, type Issue } from "@/lib/issues";
import { cn } from "@/lib/utils";
import { findSimilar, recommendPriority } from "@/lib/priority";
import { SmartPriorityCard } from "@/components/app/SmartPriorityCard";

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: "Report an Issue — CampusPulse" },
      { name: "description", content: "Report a campus problem in seconds with location, priority and a photo." },
      { property: "og:title", content: "Report an Issue — CampusPulse" },
      { property: "og:description", content: "Tell maintenance what's broken on campus in under 30 seconds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportPage,
});

const MAX_IMAGE = 2 * 1024 * 1024;
const empty = { title: "", category: "", location: "", description: "", priority: "Medium", reporter: "", image: "" };

function downscale(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file isn't a valid image"));
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function ReportPage() {
  const s = useIssuesState();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Issue | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const issues = s.status === "ready" ? s.issues : [];
  const rec = useMemo(() => recommendPriority(form, issues), [form.title, form.description, form.category, form.location, issues]); // eslint-disable-line react-hooks/exhaustive-deps
  const dupes = useMemo(() => findSimilar(form, issues).slice(0, 3), [form.title, form.description, form.category, form.location, issues]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof empty, v: string) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  async function onFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setErrors((e) => ({ ...e, image: "Please upload an image file (JPG, PNG, WEBP)" })); return; }
    if (file.size > MAX_IMAGE) { setErrors((e) => ({ ...e, image: "Image must be under 2 MB" })); return; }
    try { set("image", await downscale(file)); } catch (e) { setErrors((x) => ({ ...x, image: e instanceof Error ? e.message : "Upload failed" })); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = issueInputSchema.safeParse({ ...form, image: form.image || undefined, reporter: form.reporter || undefined });
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => { const k = String(i.path[0]); if (!errs[k]) errs[k] = i.message; });
      setErrors(errs);
      toast.error("Please fix the highlighted fields");
      return;
    }
    if (s.status !== "ready") { toast.error("Data is still loading, try again in a moment"); return; }
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    await new Promise((res) => setTimeout(res, 500));
    try {
      const issue = createIssue(r.data, { suggestedPriority: rec.priority, priorityReason: rec.summary });
      setDone(issue);
      setForm(empty);
      toast.success(`Issue ${issue.id} submitted`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setSubmitting(false);
      inFlight.current = false;
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center fade-up">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-success-soft text-success"><CheckCircle2 className="size-8" /></div>
        <h1 className="mt-6 text-3xl font-bold">Report submitted</h1>
        <p className="mt-2 text-muted-foreground">“{done.title}” is now in the maintenance queue as <b>Pending</b>.</p>
        <div className="mx-auto mt-6 w-fit rounded-2xl border bg-card px-6 py-4 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your report ID</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-display text-3xl font-bold text-primary" data-testid="report-id">{done.id}</span>
            <Button size="icon" variant="ghost" aria-label="Copy report ID" onClick={() => { void navigator.clipboard?.writeText(done.id).then(() => toast.success("ID copied"), () => toast.error("Couldn't copy")); }}><Copy /></Button>
          </div>
        </div>
        {done.priorityReason && <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground"><b className="text-foreground">Smart Priority (demo):</b> {done.priorityReason}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setDone(null)}>Report another</Button>
          <Button asChild variant="outline"><Link to="/my-reports">Track my reports</Link></Button>
          <Button asChild variant="outline"><Link to="/issues">View all issues</Link></Button>
          <Button asChild variant="ghost"><Link to="/dashboard">Dashboard</Link></Button>
        </div>
      </div>
    );
  }

  const field = (k: string) => cn(errors[k] && "border-destructive focus-visible:ring-destructive/30");
  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="text-xs font-medium text-destructive">{errors[k]}</p> : null);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="New report" title="Report an issue" text="Help us fix it fast — the more specific, the better." />
      <form onSubmit={submit} noValidate className="space-y-6 rounded-2xl border bg-card p-6 shadow-card sm:p-8 fade-up">
        <div className="grid gap-1.5">
          <Label htmlFor="title">Issue title *</Label>
          <Input id="title" placeholder="e.g. Broken fan in Room B-204" value={form.title} maxLength={100} onChange={(e) => set("title", e.target.value)} className={field("title")} />
          <Err k="title" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label>Category *</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger className={cn("w-full", field("category"))} aria-label="Category"><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Err k="category" />
          </div>
          <div className="grid gap-1.5">
            <Label>Campus location *</Label>
            <Select value={form.location} onValueChange={(v) => set("location", v)}>
              <SelectTrigger className={cn("w-full", field("location"))} aria-label="Campus location"><SelectValue placeholder="Select location" /></SelectTrigger>
              <SelectContent>{LOCATIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Err k="location" />
          </div>
        </div>
        <SmartPriorityCard rec={rec} ready={!!(form.category && form.location && form.description.trim().length >= 10)}
          chosen={form.priority} onUse={() => set("priority", rec.priority)} />
        <div className="grid gap-1.5">
          <Label>Priority *</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <button type="button" role="radio" aria-checked={form.priority === p} key={p} onClick={() => set("priority", p)}
                className={cn("rounded-xl border px-3 py-2.5 text-sm font-medium transition-all hover:border-primary/50",
                  form.priority === p ? "border-primary bg-accent text-primary ring-2 ring-primary/20" : "bg-card text-muted-foreground")}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1.5">
          <div className="flex justify-between"><Label htmlFor="desc">Description *</Label><span className="text-xs text-muted-foreground">{form.description.length}/1000</span></div>
          <Textarea id="desc" rows={5} maxLength={1000} placeholder="What's wrong, since when, and anything that would help the team find it." value={form.description} onChange={(e) => set("description", e.target.value)} className={field("description")} />
          <Err k="description" />
        </div>
        {dupes.length > 0 && (
          <div className="rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm" role="status" data-testid="duplicate-warning">
            <p className="flex items-center gap-2 font-semibold text-warning"><AlertTriangle className="size-4" /> This may already be reported</p>
            <p className="mt-1 text-muted-foreground">Open reports in the same place and category with similar wording:</p>
            <ul className="mt-2 space-y-1">
              {dupes.map(({ issue, score }) => (
                <li key={issue.id} className="flex justify-between gap-3"><span><b>{issue.id}</b> · {issue.title} <span className="text-muted-foreground">({issue.status})</span></span><span className="shrink-0 text-xs text-muted-foreground">{Math.round(score * 100)}% match</span></li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">You can still submit — similar reports raise the suggested priority.</p>
          </div>
        )}
        <div className="grid gap-1.5">
          <Label>Photo <span className="font-normal text-muted-foreground">(optional, max 2 MB)</span></Label>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
          {form.image ? (
            <div className="relative w-fit">
              <img src={form.image} alt="Preview" className="h-40 rounded-xl object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => set("image", "")} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-foreground text-background shadow"><X className="size-4" /></button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]); }}
              className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-secondary">
              <ImagePlus className="size-6 text-primary" /> Click or drop an image here
            </button>
          )}
          <Err k="image" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="reporter">Your name <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="reporter" placeholder="Leave blank to stay anonymous" maxLength={60} value={form.reporter} onChange={(e) => set("reporter", e.target.value)} />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <><Loader2 className="animate-spin" /> Submitting…</> : <><Send /> Submit report</>}
        </Button>
      </form>
    </div>
  );
}
