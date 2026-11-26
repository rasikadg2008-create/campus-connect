import { PRIORITIES, type Category, type Issue, type Priority } from "./issues";

/**
 * Smart Priority Engine — DEMO, rule-based. No AI model is called.
 * Scores category, urgency words, location, similar reports and safety impact,
 * then explains each contribution in plain language.
 */
export type Factor = { label: string; points: number; reason: string };
export type Recommendation = { priority: Priority; score: number; factors: Factor[]; summary: string };

const CATEGORY_POINTS: Record<Category, number> = { Electrical: 2, Plumbing: 2, Infrastructure: 2, Cleanliness: 1, Other: 0 };
const SAFETY_WORDS = ["fire", "spark", "shock", "exposed wire", "smoke", "gas", "collapse", "fall", "fallen", "nails", "injur", "unsafe", "safety", "dark", "slippery", "wobbl", "crack", "flood", "live wire"];
const URGENCY_WORDS = ["urgent", "asap", "immediately", "emergency", "tomorrow", "today", "exam", "not working", "no power", "since days", "everyone", "all night", "dangerous"];
const HIGH_TRAFFIC = ["Main Library", "Central Cafeteria", "Boys Hostel", "Girls Hostel", "Auditorium", "Engineering Block A", "Engineering Block B"];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set(["the", "a", "an", "is", "in", "on", "of", "and", "to", "at", "it", "for", "near", "not", "has", "are", "be", "with", "from", "this", "that", "room", "floor"]);
const words = (s: string) => new Set(norm(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w)));

export function similarity(a: string, b: string) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let inter = 0; A.forEach((w) => { if (B.has(w)) inter++; });
  return inter / Math.min(A.size, B.size);
}

/** Open reports with same category + location and overlapping wording. */
export function findSimilar(input: { title: string; description: string; category: string; location: string }, issues: Issue[], excludeId?: string) {
  const text = `${input.title} ${input.description}`;
  if (norm(text).length < 8) return [];
  return issues
    .filter((i) => i.id !== excludeId && i.status !== "Resolved" && i.category === input.category && i.location === input.location)
    .map((i) => ({ issue: i, score: similarity(text, `${i.title} ${i.description}`) }))
    .filter((x) => x.score >= 0.3)
    .sort((a, b) => b.score - a.score);
}

const hits = (text: string, list: string[]) => list.filter((w) => text.includes(w));

export function recommendPriority(input: { title: string; description: string; category: string; location: string }, issues: Issue[], excludeId?: string): Recommendation {
  const text = norm(`${input.title} ${input.description}`);
  const factors: Factor[] = [];
  const cat = input.category as Category;
  if (cat in CATEGORY_POINTS) {
    const p = CATEGORY_POINTS[cat];
    factors.push({ label: "Category", points: p, reason: p >= 2 ? `${cat} faults often stop rooms from being usable.` : p === 1 ? `${cat} issues matter but rarely stop work.` : "General requests are usually not time-critical." });
  }
  const safety = hits(text, SAFETY_WORDS);
  if (safety.length) factors.push({ label: "Safety impact", points: Math.min(4, 2 + safety.length), reason: `Mentions possible safety risk: “${safety.slice(0, 3).join("”, “")}”.` });
  const urgent = hits(text, URGENCY_WORDS);
  if (urgent.length) factors.push({ label: "Described urgency", points: Math.min(2, urgent.length), reason: `Reporter signals urgency: “${urgent.slice(0, 3).join("”, “")}”.` });
  if (HIGH_TRAFFIC.includes(input.location)) factors.push({ label: "Location", points: 1, reason: `${input.location} is a high-traffic area used by many students.` });
  const similar = input.category && input.location ? findSimilar(input, issues, excludeId).length : 0;
  if (similar) factors.push({ label: "Similar reports", points: Math.min(2, similar), reason: `${similar} other open report${similar > 1 ? "s" : ""} describe the same problem here.` });

  const score = factors.reduce((s, f) => s + f.points, 0);
  const priority: Priority = score >= 7 ? "Critical" : score >= 5 ? "High" : score >= 2 ? "Medium" : "Low";
  const top = [...factors].sort((a, b) => b.points - a.points).filter((f) => f.points > 0).slice(0, 2).map((f) => f.label.toLowerCase());
  const summary = top.length ? `Suggested ${priority} mainly because of ${top.join(" and ")} (score ${score}).` : `Suggested ${priority}: no urgency, safety or repeat signals found (score ${score}).`;
  return { priority, score, factors, summary };
}

export const priorityIndex = (p: Priority) => PRIORITIES.indexOf(p);
