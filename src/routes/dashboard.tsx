import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, CheckCircle2, ClipboardList, Loader, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { PriorityBadge, StatusBadge } from "@/components/app/badges";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { IssueDetailDialog } from "@/components/app/IssueDialogs";
import { categoryBreakdown, computeStats, monthlyReports, timeAgo, useIssuesState, type Issue } from "@/lib/issues";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — CampusPulse" },
      { name: "description", content: "Live overview of campus issues: totals, status, categories and monthly trends." },
      { property: "og:title", content: "Dashboard — CampusPulse" },
      { property: "og:description", content: "Live overview of campus issues by status, category and month." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", fontSize: 12 };

function StatCard({ label, value, icon: Icon, tone, sub }: { label: string; value: number; icon: typeof ClipboardList; tone: string; sub: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-card card-hover">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={`grid size-9 place-items-center rounded-lg ${tone}`}><Icon className="size-4.5" /></span>
      </div>
      <p className="mt-3 font-display text-4xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function Dashboard() {
  const s = useIssuesState();
  const [selected, setSelected] = useState<Issue | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Overview" title="Campus dashboard" text="Real-time health of campus facilities, based on every report submitted."
        actions={<Button asChild><Link to="/report"><Plus /> Quick report</Link></Button>} />

      {s.status === "loading" && <LoadingState />}
      {s.status === "error" && <ErrorState message={s.message} />}
      {s.status === "ready" && (() => {
        const stats = computeStats(s.issues);
        const cats = categoryBreakdown(s.issues);
        const months = monthlyReports(s.issues);
        const recent = [...s.issues].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
        const pct = (n: number) => (stats.total ? `${Math.round((n / stats.total) * 100)}% of all reports` : "No reports yet");
        return (
          <div className="space-y-6 fade-up">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total reported" value={stats.total} icon={ClipboardList} tone="bg-secondary text-primary" sub="All time" />
              <StatCard label="Pending" value={stats.pending} icon={AlertCircle} tone="bg-warning-soft text-warning" sub={pct(stats.pending)} />
              <StatCard label="In progress" value={stats.inProgress} icon={Loader} tone="bg-info-soft text-info" sub={pct(stats.inProgress)} />
              <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="bg-success-soft text-success" sub={`${stats.resolutionRate}% resolution rate`} />
            </div>

            {stats.total === 0 ? (
              <EmptyState title="No reports yet" text="Once issues are reported, charts and trends appear here." action={<Button asChild><Link to="/report">Report the first issue</Link></Button>} />
            ) : (
              <>
                <div className="grid gap-6 lg:grid-cols-5">
                  <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-3">
                    <h2 className="font-semibold">Monthly reports</h2>
                    <p className="text-xs text-muted-foreground">Reported vs. resolved over the last 6 months</p>
                    <div className="mt-4 h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={months} margin={{ left: -20, right: 8, top: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                          <Line type="monotone" dataKey="reported" name="Reported" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                          <Line type="monotone" dataKey="resolved" name="Resolved" stroke="var(--chart-2)" strokeWidth={2.5} dot={{ r: 4 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-2">
                    <h2 className="font-semibold">By category</h2>
                    <p className="text-xs text-muted-foreground">Share of all reports</p>
                    <div className="mt-4 h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={cats.filter((c) => c.count > 0)} dataKey="count" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={3}>
                            {cats.filter((c) => c.count > 0).map((c) => <Cell key={c.category} fill={COLORS[cats.indexOf(c) % COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={tooltipStyle} />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-5">
                  <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-2">
                    <h2 className="font-semibold">Issues per category</h2>
                    <div className="mt-4 h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={cats} layout="vertical" margin={{ left: 10, right: 10 }}>
                          <XAxis type="number" allowDecimals={false} hide />
                          <YAxis type="category" dataKey="category" tickLine={false} axisLine={false} fontSize={12} width={90} stroke="var(--muted-foreground)" />
                          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--secondary)" }} />
                          <Bar dataKey="count" name="Issues" radius={[0, 8, 8, 0]} fill="var(--chart-1)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="rounded-2xl border bg-card p-5 shadow-card lg:col-span-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold">Recent reports</h2>
                      <Link to="/issues" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">View all <ArrowRight className="size-3.5" /></Link>
                    </div>
                    <ul className="mt-3 divide-y">
                      {recent.map((i) => (
                        <li key={i.id}>
                          <button onClick={() => setSelected(i)} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-secondary">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{i.title}</p>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{i.location} · {timeAgo(i.createdAt)}</p>
                            </div>
                            <div className="hidden shrink-0 items-center gap-2 sm:flex"><PriorityBadge priority={i.priority} /><StatusBadge status={i.status} /></div>
                            <StatusBadge status={i.status} className="sm:hidden" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </div>
        );
      })()}
      <IssueDetailDialog issue={selected} onOpenChange={(o) => !o && setSelected(null)} />
    </div>
  );
}
