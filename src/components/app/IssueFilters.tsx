import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, STATUSES, type Issue } from "@/lib/issues";

export type Filters = { q: string; category: string; status: string; sort: "newest" | "oldest" | "priority" };
export const defaultFilters: Filters = { q: "", category: "all", status: "all", sort: "newest" };
const prioRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export function applyFilters(issues: Issue[], f: Filters) {
  const q = f.q.trim().toLowerCase();
  return issues
    .filter((i) => f.category === "all" || i.category === f.category)
    .filter((i) => f.status === "all" || i.status === f.status)
    .filter((i) => !q || [i.title, i.description, i.location, i.id, i.category].some((x) => x.toLowerCase().includes(q)))
    .sort((a, b) =>
      f.sort === "priority" ? prioRank[a.priority] - prioRank[b.priority] || b.createdAt.localeCompare(a.createdAt)
        : f.sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
}

export function IssueFilters({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-card md:flex-row">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search issues" placeholder="Search title, location, ID…" className="pl-9" value={value.q} onChange={(e) => onChange({ ...value, q: e.target.value })} />
      </div>
      <div className="grid grid-cols-3 gap-2 md:flex">
        <Select value={value.category} onValueChange={(v) => onChange({ ...value, category: v })}>
          <SelectTrigger aria-label="Filter by category" className="w-full md:w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All categories</SelectItem>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={value.status} onValueChange={(v) => onChange({ ...value, status: v })}>
          <SelectTrigger aria-label="Filter by status" className="w-full md:w-36"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All statuses</SelectItem>{STATUSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={value.sort} onValueChange={(v) => onChange({ ...value, sort: v as Filters["sort"] })}>
          <SelectTrigger aria-label="Sort" className="w-full md:w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="priority">By priority</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
