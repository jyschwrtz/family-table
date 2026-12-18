"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Compass,
  Home,
  Leaf,
  LogOut,
  Sparkles,
  Soup,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { signOut } from "@/app/login/actions";

const destinations: {
  href: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/meal-plan", label: "Meal Plan", icon: CalendarDays },
  { href: "/recipes", label: "Recipes", icon: BookOpen },
  { href: "/daily-dozen", label: "Daily Dozen", icon: Leaf },
];

function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Family Table home">
      <span className="brand-mark"><Soup size={21} strokeWidth={1.8} /></span>
      <span className="brand-name">family<span>table</span></span>
    </Link>
  );
}

function Navigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      className={mobile ? "bottom-navigation" : "sidebar-navigation"}
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
    >
      {destinations.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/"
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            className={`navigation-link${active ? " is-active" : ""}`}
            href={href}
            key={href}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={20} strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return children;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <p className="sidebar-label">YOUR FAMILY</p>
        <Navigation />
        <div className="sidebar-note">
          <span className="sidebar-note-icon"><Leaf size={17} /></span>
          <p>A little good,<br />every day.</p>
          <span className="sidebar-note-sparkle"><Sparkles size={20} /></span>
        </div>
        <div className="sidebar-footer">
          <span className="family-avatar" aria-hidden="true">F</span>
          <span><strong>Family Table</strong><small>Our kitchen</small></span>
          <form action={signOut}>
            <button className="logout-button" type="submit" aria-label="Sign out">
              <LogOut size={17} aria-hidden="true" />
            </button>
          </form>
        </div>
      </aside>

      <main className="main-panel">
        <header className="mobile-header">
          <Brand />
          <div className="mobile-account">
            <span className="family-avatar" aria-label="Family profile">F</span>
            <form action={signOut}>
              <button className="logout-button" type="submit" aria-label="Sign out">
                <LogOut size={17} aria-hidden="true" />
              </button>
            </form>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>

      <Navigation mobile />
    </div>
  );
}
