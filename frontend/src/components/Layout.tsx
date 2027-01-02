import { Briefcase, Building2, LayoutDashboard, SquareKanban, Users } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { ThemeToggle } from "./ThemeToggle";

const SECTIONS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/organizations", label: "Organizations", icon: Building2 },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/deals", label: "Deals", icon: Briefcase },
  { to: "/pipeline", label: "Pipeline", icon: SquareKanban },
];

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="var(--midnight)" />
      <path
        d="M9 18.5 14.5 24 25 11"
        fill="none"
        stroke="var(--sea-green)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10.5" cy="10.5" r="2.6" fill="var(--marigold)" />
    </svg>
  );
}

export function Layout() {
  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-links">
          <div className="brand">
            <Logo />
            Accountable
          </div>
          {SECTIONS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
        <ThemeToggle />
        <p className="tagline">Know what to do next.</p>
      </nav>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
