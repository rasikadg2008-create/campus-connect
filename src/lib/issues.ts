import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * Issue data layer. Currently backed by localStorage; the public API
 * (useIssues, createIssue, updateIssue, deleteIssue, resetDemoData) is the
 * seam to swap in a real database later.
 */
export const CATEGORIES = ["Electrical", "Plumbing", "Cleanliness", "Infrastructure", "Other"] as const;
export const STATUSES = ["Pending", "In Progress", "Resolved"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const LOCATIONS = [
  "Main Library", "Engineering Block A", "Engineering Block B", "Science Labs",
  "Boys Hostel", "Girls Hostel", "Central Cafeteria", "Sports Complex",
  "Admin Building", "Auditorium", "Parking Lot", "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

export interface Issue {
  id: string;
  title: string;
  category: Category;
  location: string;
  description: string;
  priority: Priority;
  status: Status;
  image?: string;
  reporter: string;
  createdAt: string;
  updatedAt: string;
  assignee?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  /** Smart Priority Engine suggestion at submit time (demo, rule-based). */
  suggestedPriority?: Priority;
  priorityReason?: string;
  history: HistoryEntry[];
}

export interface HistoryEntry { at: string; status: Status; text: string; by: string }

export const TEAMS = ["Unassigned", "Electrical Team", "Plumbing Team", "Housekeeping", "Civil Works", "IT Support"] as const;

export const issueInputSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(100, "Title must be under 100 characters"),
  category: z.enum(CATEGORIES, { message: "Choose a category" }),
  location: z.string().trim().min(2, "Choose a campus location").max(80),
  description: z.string().trim().min(15, "Describe the issue in at least 15 characters").max(1000, "Description must be under 1000 characters"),
  priority: z.enum(PRIORITIES, { message: "Choose a priority" }),
  reporter: z.string().trim().max(60).optional(),
  image: z.string().optional(),
});
export type IssueInput = z.infer<typeof issueInputSchema>;

export const NEXT_STATUS: Record<Status, Status | null> = {
  Pending: "In Progress",
  "In Progress": "Resolved",
  Resolved: null,
};

const KEY = "campuspulse.issues.v1";
const MINE_KEY = "campuspulse.myReports.v1";

function daysAgo(d: number, h = 10) {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(h, (d * 7) % 60, 0, 0);
  return t.toISOString();
}

const SEED_TEAM: Record<Category, string> = { Electrical: "Electrical Team", Plumbing: "Plumbing Team", Cleanliness: "Housekeeping", Infrastructure: "Civil Works", Other: "IT Support" };

export function buildSeed(): Issue[] {
  const raw: [string, Category, string, Priority, Status, number, string, string][] = [
    ["Flickering tube lights in Reading Hall 2", "Electrical", "Main Library", "Medium", "Pending", 1, "Aarav M.", "Three tube lights above the silent study tables flicker constantly, making it hard to read in the evening."],
    ["Water leaking from ceiling near Lab 204", "Plumbing", "Science Labs", "High", "In Progress", 2, "Priya S.", "Water is dripping from the ceiling onto the corridor floor outside Chemistry Lab 204. The floor is slippery."],
    ["Overflowing dustbins at cafeteria entrance", "Cleanliness", "Central Cafeteria", "Medium", "Resolved", 3, "Rohan K.", "Both dustbins at the main entrance have been overflowing since lunch and are attracting flies."],
    ["Broken bench in basketball court seating", "Infrastructure", "Sports Complex", "Low", "Pending", 4, "Sneha R.", "The second wooden bench on the left side has a broken plank with exposed nails."],
    ["No power in classroom A-112 sockets", "Electrical", "Engineering Block A", "High", "In Progress", 5, "Karthik V.", "None of the wall sockets in A-112 are working. Students cannot charge laptops during labs."],
    ["Washroom tap running continuously", "Plumbing", "Boys Hostel", "Medium", "Resolved", 9, "Dev P.", "Second floor washroom tap near the window does not close fully and wastes water all night."],
    ["Projector not turning on in Seminar Hall", "Electrical", "Auditorium", "Critical", "Pending", 0, "Ananya T.", "The main projector shows no power light. A guest lecture is scheduled for tomorrow morning."],
    ["Potholes near two-wheeler parking", "Infrastructure", "Parking Lot", "Medium", "In Progress", 14, "Vikram J.", "Large potholes have formed near the entry gate of the two-wheeler parking and fill with water when it rains."],
    ["Stray paper waste in Block B stairwell", "Cleanliness", "Engineering Block B", "Low", "Resolved", 20, "Meera N.", "Stairwell between 2nd and 3rd floor has not been swept and has paper waste scattered."],
    ["Drinking water cooler not cooling", "Plumbing", "Girls Hostel", "High", "Pending", 6, "Ishita G.", "The water cooler on the ground floor dispenses warm water. Several residents have complained."],
    ["Wi-Fi access point dead in admin lobby", "Other", "Admin Building", "Medium", "Resolved", 35, "Rahul D.", "Access point in the lobby shows a red light and no network is available in the waiting area."],
    ["Cracked window pane in Room B-305", "Infrastructure", "Engineering Block B", "High", "Resolved", 42, "Nikhil A.", "A window pane is cracked and could fall. Students have taped it temporarily."],
    ["Street lights off on hostel road", "Electrical", "Boys Hostel", "Critical", "Resolved", 55, "Arjun B.", "Four street lights between the main gate and the hostel are off, making the road very dark at night."],
    ["Mold on library basement walls", "Cleanliness", "Main Library", "Medium", "In Progress", 63, "Kavya L.", "Black mold patches are visible on the basement archive walls and there is a musty smell."],
    ["Blocked drain in cafeteria kitchen", "Plumbing", "Central Cafeteria", "High", "Resolved", 75, "Sanjay H.", "Kitchen floor drain is blocked and water is collecting near the cooking area."],
    ["Loose railing on auditorium balcony", "Infrastructure", "Auditorium", "Critical", "Resolved", 88, "Pooja C.", "The balcony railing on the right side wobbles when touched. It is a safety risk during events."],
    ["Lost and found box request", "Other", "Sports Complex", "Low", "Resolved", 110, "Tanvi E.", "Requesting a lost and found box at the sports complex reception for misplaced items."],
    ["AC leaking water in computer lab", "Other", "Engineering Block A", "Medium", "Resolved", 130, "Yash F.", "The split AC in computer lab 3 drips water onto the desks below."],
  ];
  return raw.map(([title, category, location, priority, status, d, reporter, description], i) => {
    const createdAt = daysAgo(d, 8 + (i % 10));
    const startedAt = daysAgo(Math.max(0, d - 1), 11);
    const resolvedAt = daysAgo(Math.max(0, d - 1 - (i % 3)), 16);
    const team = SEED_TEAM[category];
    const history: HistoryEntry[] = [{ at: createdAt, status: "Pending", text: "Report submitted", by: reporter }];
    if (status !== "Pending") history.push({ at: startedAt, status: "In Progress", text: `Assigned to ${team}, work started`, by: "Admin" });
    if (status === "Resolved") history.push({ at: resolvedAt, status: "Resolved", text: "Fixed and verified on site", by: team });
    return {
      id: `CP-${String(1001 + i)}`,
      title, category, location, priority, status, reporter, description,
      createdAt, history,
      updatedAt: history[history.length - 1]!.at,
      ...(status !== "Pending" ? { assignee: team } : {}),
      ...(status === "Resolved" ? { resolvedAt, resolutionNote: "Fixed and verified on site" } : {}),
    };
  });
}

type State = { status: "loading" } | { status: "ready"; issues: Issue[] } | { status: "error"; message: string };

let state: State = { status: "loading" };
const listeners = new Set<() => void>();
const SERVER_STATE: State = { status: "loading" };

function emit() { listeners.forEach((l) => l()); }

function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const seed = buildSeed();
      window.localStorage.setItem(KEY, JSON.stringify(seed));
      state = { status: "ready", issues: seed };
    } else {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Stored data is corrupted");
      state = { status: "ready", issues: (parsed as Issue[]).map(normalize) };
    }
  } catch (e) {
    state = { status: "error", message: e instanceof Error ? e.message : "Could not read saved data" };
  }
  emit();
}

/** Upgrade reports saved by older versions (no history yet). */
export function normalize(i: Issue): Issue {
  if (Array.isArray(i.history) && i.history.length) return i;
  const h: HistoryEntry[] = [{ at: i.createdAt, status: "Pending", text: "Report submitted", by: i.reporter }];
  if (i.status !== "Pending") h.push({ at: i.updatedAt, status: i.status, text: `Marked ${i.status}`, by: "Admin" });
  return { ...i, history: h, ...(i.status === "Resolved" && !i.resolvedAt ? { resolvedAt: i.updatedAt } : {}) };
}

function persist(issues: Issue[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(issues));
    state = { status: "ready", issues };
    emit();
  } catch {
    throw new Error("Storage is full. Try a smaller image or reset demo data.");
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (state.status === "loading") setTimeout(load, 250);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) load(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

export function useIssuesState(): State {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

function current(): Issue[] {
  return state.status === "ready" ? state.issues : [];
}

export function createIssue(input: IssueInput, meta?: { suggestedPriority: Priority; priorityReason: string }): Issue {
  const data = issueInputSchema.parse(input);
  const list = current();
  const maxNum = list.reduce((m, i) => Math.max(m, Number(i.id.replace("CP-", "")) || 0), 1000);
  const now = new Date().toISOString();
  const issue: Issue = {
    id: `CP-${maxNum + 1}`,
    title: data.title, category: data.category, location: data.location,
    description: data.description, priority: data.priority,
    reporter: data.reporter || "Anonymous student",
    status: "Pending", createdAt: now, updatedAt: now,
    history: [{ at: now, status: "Pending", text: "Report submitted", by: data.reporter || "Anonymous student" }],
    ...(data.image ? { image: data.image } : {}),
    ...(meta ?? {}),
  };
  persist([issue, ...list]);
  try { window.localStorage.setItem(MINE_KEY, JSON.stringify([issue.id, ...getMyReportIds()])); } catch { /* ignore */ }
  return issue;
}

export function getMyReportIds(): string[] {
  try { const v = JSON.parse(window.localStorage.getItem(MINE_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

export function updateIssue(id: string, patch: Partial<Omit<Issue, "id" | "createdAt" | "history">>, log?: string) {
  const now = new Date().toISOString();
  persist(current().map((i) => {
    if (i.id !== id) return i;
    const next: Issue = { ...i, ...patch, updatedAt: now };
    const entries: HistoryEntry[] = [];
    if (patch.status && patch.status !== i.status) {
      entries.push({ at: now, status: patch.status, text: log || `Status changed to ${patch.status}`, by: "Admin" });
      if (patch.status === "Resolved") next.resolvedAt = now;
      else delete next.resolvedAt;
    } else if (log) entries.push({ at: now, status: next.status, text: log, by: "Admin" });
    next.history = [...(i.history ?? []), ...entries];
    return next;
  }));
}

export function deleteIssue(id: string) {
  persist(current().filter((i) => i.id !== id));
}

export function resetDemoData() {
  try { window.localStorage.removeItem(MINE_KEY); } catch { /* ignore */ }
  persist(buildSeed());
}

export function computeStats(issues: Issue[]) {
  const by = (s: Status) => issues.filter((i) => i.status === s).length;
  const total = issues.length;
  const resolved = by("Resolved");
  return {
    total, pending: by("Pending"), inProgress: by("In Progress"), resolved,
    resolutionRate: total ? Math.round((resolved / total) * 100) : 0,
  };
}

export function categoryBreakdown(issues: Issue[]) {
  return CATEGORIES.map((c) => ({ category: c, count: issues.filter((i) => i.category === c).length }));
}

export function monthlyReports(issues: Issue[], months = 6, now = new Date()) {
  const out: { month: string; reported: number; resolved: number }[] = [];
  for (let k = months - 1; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const inMonth = issues.filter((i) => {
      const c = new Date(i.createdAt);
      return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
    });
    out.push({
      month: d.toLocaleString("en-US", { month: "short" }),
      reported: inMonth.length,
      resolved: inMonth.filter((i) => i.status === "Resolved").length,
    });
  }
  return out;
}

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function locationBreakdown(issues: Issue[]) {
  const m = new Map<string, number>();
  issues.forEach((i) => m.set(i.location, (m.get(i.location) ?? 0) + 1));
  return [...m.entries()].map(([location, count]) => ({ location, count })).sort((a, b) => b.count - a.count);
}

export function statusBreakdown(issues: Issue[]) {
  return STATUSES.map((s) => ({ status: s, count: issues.filter((i) => i.status === s).length }));
}

/** Average hours from report to resolution, over resolved reports. null if none. */
export function avgResolutionHours(issues: Issue[]) {
  const r = issues.filter((i) => i.status === "Resolved" && i.resolvedAt);
  if (!r.length) return null;
  const total = r.reduce((s, i) => s + (new Date(i.resolvedAt!).getTime() - new Date(i.createdAt).getTime()), 0);
  return Math.max(0, Math.round(total / r.length / 36e5));
}

export function formatDuration(hours: number | null) {
  if (hours === null) return "—";
  if (hours < 24) return `${hours}h`;
  const d = Math.floor(hours / 24), h = hours % 24;
  return h ? `${d}d ${h}h` : `${d}d`;
}
