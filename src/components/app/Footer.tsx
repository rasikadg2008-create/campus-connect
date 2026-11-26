import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
export function Footer() {
  return (
    <footer className="bg-navy text-navy-muted">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo inverted />
          <p className="mt-3 max-w-sm text-sm">Smart campus issue reporting for students and the teams that keep campus running.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-navy-foreground">Product</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/dashboard" className="hover:text-cyan">Dashboard</Link></li>
            <li><Link to="/issues" className="hover:text-cyan">All issues</Link></li>
            <li><Link to="/report" className="hover:text-cyan">Report an issue</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-navy-foreground">Teams</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/admin" className="hover:text-cyan">Management panel</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-foreground/10 py-5 text-center text-xs">© 2026 CampusPulse · Prototype — data is stored in this browser.</div>
    </footer>
  );
}
