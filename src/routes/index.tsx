import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Bell, Camera, CheckCircle2, ClipboardList, MapPin, ShieldCheck, Timer, Wrench, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge, PriorityBadge } from "@/components/app/badges";
import { computeStats, useIssuesState } from "@/lib/issues";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CampusPulse — A Smarter Campus Starts With One Report" },
      { name: "description", content: "Students report campus problems in seconds. Maintenance teams prioritize, track and resolve them from one live dashboard." },
      { property: "og:title", content: "CampusPulse — A Smarter Campus Starts With One Report" },
      { property: "og:description", content: "Smart campus issue reporting and management for students and maintenance teams." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Camera, title: "Report in 30 seconds", text: "Title, location, a photo — done. No forms that feel like paperwork." },
  { icon: BarChart3, title: "Live analytics", text: "See which buildings and categories need attention, month by month." },
  { icon: Zap, title: "Smart prioritization", text: "Critical safety issues rise to the top so teams fix what matters first." },
  { icon: Wrench, title: "Built for maintenance", text: "One panel to move work from Pending to In Progress to Resolved." },
  { icon: Bell, title: "Transparent status", text: "Every student can track their report instead of wondering if anyone saw it." },
  { icon: ShieldCheck, title: "Ready to scale", text: "Designed to plug into campus login and a central database." },
];

const steps = [
  { icon: ClipboardList, title: "Report", text: "A student spots a problem and submits it with a photo and exact location." },
  { icon: Timer, title: "Prioritize", text: "Maintenance sees it instantly, sorted by urgency, category and building." },
  { icon: CheckCircle2, title: "Resolve", text: "The team updates status as work progresses until it's marked resolved." },
];

function Landing() {
  const s = useIssuesState();
  const issues = s.status === "ready" ? s.issues : [];
  const stats = computeStats(issues);
  const preview = issues.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <div className="absolute inset-0 grid-bg" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-28">
          <div className="fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-navy-foreground/15 px-3 py-1 text-xs font-medium text-navy-muted">
              <span className="size-2 rounded-full bg-cyan pulse-dot" /> Live campus issue tracking
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
              A Smarter Campus Starts With <span className="text-cyan">One Report.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-navy-muted">
              Broken lights, leaking taps, overflowing bins — campus problems get noticed by hundreds and reported by no one.
              CampusPulse gives students a 30-second way to report them and gives maintenance teams one place to fix them.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/report">Report an Issue <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline" className="border-navy-foreground/20 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground">
                <Link to="/dashboard">Explore Dashboard</Link>
              </Button>
            </div>
          </div>
          <div className="fade-up [animation-delay:150ms]">
            <div className="rounded-2xl border border-navy-foreground/10 bg-card p-5 text-card-foreground shadow-lift">
              <div className="flex items-center justify-between">
                <p className="font-display font-semibold">Latest reports</p>
                <span className="text-xs text-muted-foreground">{stats.total} total</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[["Pending", stats.pending], ["In progress", stats.inProgress], ["Resolved", stats.resolved]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">{k}</p>
                    <p className="font-display text-2xl font-bold">{v}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2">
                {preview.length === 0 && Array.from({ length: 3 }).map((_, i) => <li key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)}
                {preview.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{i.title}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{i.location}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1"><StatusBadge status={i.status} /><PriorityBadge priority={i.priority} /></div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Problem / solution */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div className="rounded-2xl border bg-card p-8 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-destructive">The problem</p>
          <h2 className="mt-2 text-2xl font-bold">Issues go unreported — or get lost in email.</h2>
          <p className="mt-3 text-muted-foreground">Students don't know who to tell. Complaints scatter across WhatsApp groups and notice boards. Maintenance teams can't see the full picture, so small problems become expensive ones.</p>
        </div>
        <div className="rounded-2xl border border-primary/20 bg-accent p-8 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">The solution</p>
          <h2 className="mt-2 text-2xl font-bold">One channel, one dashboard, full visibility.</h2>
          <p className="mt-3 text-muted-foreground">CampusPulse collects every report with location, category and priority, then turns them into a live queue and clear analytics for the people who fix them.</p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Features</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Everything a campus needs to stay in shape.</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-card card-hover">
              <div className="grid size-11 place-items-center rounded-xl bg-secondary text-primary"><f.icon className="size-5" /></div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-card">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">How it works</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">From spotted to solved in three steps.</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl bg-secondary p-6">
                <span className="font-display text-5xl font-bold text-primary/15">0{i + 1}</span>
                <div className="mt-2 flex items-center gap-2"><s.icon className="size-5 text-primary" /><h3 className="text-lg font-semibold">{s.title}</h3></div>
                <p className="mt-2 text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Impact */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="rounded-3xl bg-navy p-8 text-navy-foreground sm:p-12">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan">Impact</p>
              <h2 className="mt-2 text-2xl font-bold">Measured on this campus, live.</h2>
            </div>
            {[
              [stats.total, "Issues reported"],
              [stats.resolved, "Issues resolved"],
              [`${stats.resolutionRate}%`, "Resolution rate"],
            ].map(([v, k]) => (
              <div key={k as string} className="border-l border-navy-foreground/15 pl-6">
                <p className="font-display text-5xl font-bold">{v}</p>
                <p className="mt-1 text-sm text-navy-muted">{k}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/report">Report an Issue <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline" className="border-navy-foreground/20 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground"><Link to="/issues">Browse issues</Link></Button>
          </div>
        </div>
      </section>
    </div>
  );
}
