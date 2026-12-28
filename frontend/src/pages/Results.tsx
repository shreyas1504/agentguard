import { AlertTriangle, Braces, FileJson, Search } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CriteriaBadge,
  EmptyState,
  Figures,
  Limitations,
  MetricTable,
  PageHeader,
  Provenance,
  Section,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useBundle } from "@/lib/data";
import { isScalar } from "@/lib/format";
import { area, figureUrls } from "@/lib/lab";
import type { ResultFile } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL = "all";

function Detail({ f, figures }: { f: ResultFile; figures: string[] }) {
  const env = f.envelope;
  const entries = Object.entries(env.metrics);
  const scalar = entries.filter(([, m]) => isScalar(m)).map(([name, metric]) => ({ name, metric }));
  const nested = entries.filter(([, m]) => !isScalar(m));
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-sm text-white">{env.experiment}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              task {env.task}, {entries.length} metrics
            </p>
          </div>
          <CriteriaBadge env={env} />
        </div>
        <div className="mt-4">
          <Provenance env={env} path={f.path} />
        </div>
        <Limitations env={env} />
      </Card>
      <MetricTable rows={scalar} />
      {nested.length > 0 && (
        <div className="space-y-2">
          {nested.map(([name, m]) => (
            <details key={name} className="group rounded-xl border border-white/6 bg-ink-900/60">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:text-white">
                <Braces className="h-4 w-4 text-brand-soft" />
                <span className="font-mono text-xs">{name}</span>
                <span className="text-xs text-slate-500">structured value</span>
              </summary>
              <pre className="max-h-96 overflow-auto border-t border-white/6 px-4 py-3 font-mono text-[11px] leading-relaxed text-slate-400">
                {JSON.stringify(m.value, null, 2)}
              </pre>
            </details>
          ))}
        </div>
      )}
      <Figures urls={figureUrls(env, figures)} />
    </div>
  );
}

export function Results() {
  const { files, problems, figures } = useBundle();
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState(ALL);
  const [picked, setPicked] = useState("");

  const zones = useMemo(() => [ALL, ...new Set(files.map((f) => area(f.path)))], [files]);
  const shown = files.filter((f) => {
    const q = query.trim().toLowerCase();
    const hit = !q || `${f.path} ${f.envelope.experiment} ${f.envelope.task}`.toLowerCase().includes(q);
    return hit && (zone === ALL || area(f.path) === zone);
  });
  const current = shown.find((f) => f.path === picked) ?? shown[0];

  return (
    <>
      <PageHeader eyebrow="Results explorer" title="Every number, with where it came from">
        Each file in results/ is one experiment run from a clean commit: its seed, the git commit,
        the config and data hashes, the criteria fixed before it ran, and the limitations it
        admits. Nothing on this site is typed in by hand.
      </PageHeader>
      <Section className="pt-0">
        {problems.length > 0 && (
          <Card className="mb-5 border-decline/30 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-decline">
              <AlertTriangle className="h-4 w-4" /> {problems.length} results file(s) could not be read
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-400">
              {problems.map((p) => (
                <li key={p.path}>
                  <span className="font-mono">{p.path}</span>: {p.reason}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {!files.length ? (
          <EmptyState experiment="make reproduce" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <aside className="space-y-3 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-auto">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search files, experiments, tasks"
                  className="h-10 w-full rounded-xl border border-white/10 bg-ink-850 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-brand/60"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {zones.map((z) => (
                  <button
                    key={z}
                    onClick={() => setZone(z)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs transition-colors",
                      z === zone ? "border-brand/50 bg-brand/15 text-brand-soft" : "border-white/8 text-slate-400 hover:text-white",
                    )}
                  >
                    {z}
                  </button>
                ))}
              </div>
              <ul className="space-y-1">
                {shown.map((f) => (
                  <li key={f.path}>
                    <button
                      onClick={() => setPicked(f.path)}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition-colors",
                        current?.path === f.path ? "bg-white/8 text-white" : "text-slate-400 hover:bg-white/4 hover:text-white",
                      )}
                    >
                      <FileJson className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-soft" />
                      <span className="min-w-0">
                        <span className="block truncate font-mono text-xs">{f.path.replace(/^results\//, "")}</span>
                        <span className="text-[11px] text-slate-500">{f.envelope.data_kind}</span>
                      </span>
                    </button>
                  </li>
                ))}
                {!shown.length && <li className="px-3 py-2 text-xs text-slate-500">No file matches.</li>}
              </ul>
              <Badge variant="muted">
                {shown.length} of {files.length} files
              </Badge>
            </aside>
            <div className="min-w-0">{current && <Detail f={current} figures={figures} />}</div>
          </div>
        )}
      </Section>
    </>
  );
}
