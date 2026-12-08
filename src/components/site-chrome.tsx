import { Link } from "@tanstack/react-router";
import { Menu, Plus, Sparkles, X } from "lucide-react";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";

const pageLinks = [
  { to: "/", label: "Home" },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader({ onNewProject }: { onNewProject?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-transparent px-4 pt-3">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl border border-neutral-200/80 bg-transparent px-4 backdrop-blur-xl sm:px-6">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          Codebox
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {pageLinks.map((page) => (
            <Link
              key={page.to}
              to={page.to}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            >
              {page.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {onNewProject ? (
            <button
              type="button"
              onClick={onNewProject}
              className="hidden items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              New project
            </button>
          ) : (
            <Link
              to="/chat"
              className="hidden rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 sm:inline-flex"
            >
              Open workspace
            </Link>
          )}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="mx-auto mt-2 max-w-6xl rounded-2xl border border-neutral-200/80 bg-transparent px-4 py-2 backdrop-blur-xl md:hidden"
        >
          {pageLinks.map((page) => (
            <Link
              key={page.to}
              to={page.to}
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
            >
              {page.label}
            </Link>
          ))}
          <Link
            to="/chat"
            onClick={() => setMenuOpen(false)}
            className="mt-1 block rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
          >
            Open workspace
          </Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-7 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-900">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-white">
              <Sparkles className="h-3 w-3" />
            </span>
            Codebox
          </Link>
          <p className="mt-2 text-xs text-neutral-500">
            © {new Date().getFullYear()} Codebox. Make your next idea real.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          {pageLinks.slice(1).map((page) => (
            <Link
              key={page.to}
              to={page.to}
              className="text-neutral-600 hover:text-neutral-950"
            >
              {page.label}
            </Link>
          ))}
          <Link to="/chat" className="text-neutral-600 hover:text-neutral-950">
            Workspace
          </Link>
        </nav>
      </div>
    </footer>
  );
}
