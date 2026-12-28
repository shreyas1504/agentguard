import { AnimatePresence, motion } from "framer-motion";
import { Github, Menu, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useResultsState } from "@/lib/data";
import { cn, DOCS_URL, REPO_URL } from "@/lib/utils";

const NAV = [
  { to: "/arena", label: "Arena" },
  { to: "/lab", label: "Fraud lab" },
  { to: "/results", label: "Results" },
];

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-sky-500 shadow-glow">
        <ShieldCheck className="h-4.5 w-4.5 text-ink-950" strokeWidth={2.5} />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-white">
        Agent<span className="text-brand-soft">Guard</span>
      </span>
    </Link>
  );
}

function Banner() {
  return (
    <div className="border-b border-white/6 bg-ink-950/80 py-1.5 text-center text-xs text-slate-400">
      <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse-dot rounded-full bg-approve align-middle" />
      Simulated data only. Every number on this site is read from a committed results file with its
      provenance.
    </div>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="sticky top-0 z-40 border-b border-white/6 bg-ink-950/75 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-white/7 text-white" : "text-slate-400 hover:text-white",
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
          <a
            href={DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-white"
          >
            Write-up
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
            className="ml-2 grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <Github className="h-4 w-4" />
          </a>
        </nav>
        <button
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Menu"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/6 md:hidden"
          >
            <div className="container flex flex-col gap-1 py-3">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5">
                  {n.label}
                </NavLink>
              ))}
              <a href={DOCS_URL} className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5">
                Write-up
              </a>
              <a href={REPO_URL} className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5">
                GitHub
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-white/6 py-10 text-sm text-slate-500">
      <div className="container flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="max-w-md">
            An open-source firewall and benchmark for AI-agent payments, with a pre-registered fraud
            lab behind every number. Code Apache-2.0, text and data CC-BY-4.0.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/arena" className="hover:text-white">Arena</Link>
          <Link to="/lab" className="hover:text-white">Fraud lab</Link>
          <Link to="/results" className="hover:text-white">All results</Link>
          <a href={DOCS_URL} className="hover:text-white">Write-up</a>
          <a href={REPO_URL} className="hover:text-white">GitHub</a>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const state = useResultsState();
  useEffect(() => window.scrollTo({ top: 0 }), [pathname]);
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink-950 text-slate-200">
      <div className="mask-fade-top pointer-events-none fixed inset-0 bg-grid" />
      <div className="pointer-events-none fixed -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
      <div className="relative">
        <Banner />
        <Navbar />
        {state.status === "error" && (
          <div className="container mt-6 rounded-xl border border-decline/30 bg-decline/10 p-4 text-sm text-decline">
            Could not load the results bundle ({state.error}). Run <code>npm run bundle</code> in
            frontend/.
          </div>
        )}
        <main>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
