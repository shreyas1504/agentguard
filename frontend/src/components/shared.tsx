import { motion } from "framer-motion";
import { AlertTriangle, Ban, CheckCircle2, ExternalLink, FileJson, Info, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useResultsState } from "@/lib/data";
import { formatMetric, num, short } from "@/lib/format";
import { criteriaSummary } from "@/lib/lab";
import type { Action, Envelope, LayerState, Metric } from "@/lib/types";
import { cn, repoFile } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="container pt-14 pb-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">{title}</h1>
            {children && <div className="mt-3 text-base leading-relaxed text-slate-400">{children}</div>}
          </div>
          {actions}
        </div>
      </motion.div>
    </div>
  );
}

export function Section({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("container py-6", className)}>
      {title && <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>}
      {description && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">{description}</p>}
      <div className={cn(title || description ? "mt-5" : "")}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "default",
  volatile,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "default" | "approve" | "stepup" | "decline" | "brand";
  volatile?: boolean;
}) {
  const color = {
    default: "text-white",
    approve: "text-approve",
    stepup: "text-stepup",
    decline: "text-decline",
    brand: "text-brand-soft",
  }[tone];
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        {volatile && (
          <Badge variant="muted" title="Depends on the machine's clock; kept out of the results hash.">
            machine-dependent
          </Badge>
        )}
      </div>
      <p className={cn("mt-2 font-mono text-2xl font-semibold tabular-nums", color)}>{value}</p>
      {sub && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{sub}</p>}
    </Card>
  );
}

export function Provenance({ env, path }: { env: Envelope; path: string }) {
  const p = env.provenance;
  const chip = "rounded-md bg-white/4 px-2 py-0.5 font-mono text-[11px] text-slate-400";
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <a href={repoFile(path)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-soft hover:underline">
        <FileJson className="h-3.5 w-3.5" />
        {path}
      </a>
      <span className={chip}>seed {p.seed}</span>
      <span className={chip}>git {short(p.git_sha, 7)}</span>
      <span className={chip}>config {short(p.config_hash, 8)}</span>
      <span className={chip}>data {short(p.data_hash, 8)}</span>
      <span className={chip}>{env.data_kind}</span>
      <span className={cn(chip, p.git_dirty ? "text-decline" : "text-approve")}>
        {p.git_dirty ? "dirty tree" : "clean commit"}
      </span>
      {env.preregistration && (
        <a href={repoFile(env.preregistration)} target="_blank" rel="noreferrer" className={cn(chip, "inline-flex items-center gap-1 hover:text-white")}>
          pre-registered <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

export function Limitations({ env }: { env: Envelope }) {
  if (!env.limitations.length) return null;
  return (
    <div className="mt-4 rounded-xl border border-stepup/15 bg-stepup/4 p-4">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stepup">
        <AlertTriangle className="h-3.5 w-3.5" /> Limitations, as the results file states them
      </p>
      <ul className="mt-2 space-y-1.5 text-sm text-slate-400">
        {env.limitations.map((l) => (
          <li key={l} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-600" />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EmptyState({ experiment }: { experiment: string }) {
  const state = useResultsState();
  if (state.status === "loading") return <Loading />;
  return (
    <Card className="flex items-start gap-3 p-6 text-sm text-slate-400">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <div>
        No results for this page yet. Run <code className="text-slate-200">make reproduce</code> (or{" "}
        <code className="text-slate-200">{experiment}</code>) to generate them; this page reads
        results/*.json and shows nothing else.
      </div>
    </Card>
  );
}

export function Loading() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-16 animate-shimmer rounded-xl bg-shimmer"
        />
      ))}
    </div>
  );
}

export function MetricTable({ rows }: { rows: { name: string; metric: Metric }[] }) {
  if (!rows.length) return null;
  return (
    <Table>
      <THead>
        <tr>
          <TH>Metric</TH>
          <TH>Value [confidence interval]</TH>
          <TH>Unit</TH>
          <TH className="text-right">n</TH>
        </tr>
      </THead>
      <TBody>
        {rows.map(({ name, metric }) => (
          <TR key={name}>
            <TD className="font-mono text-xs text-slate-400">
              {name}
              {metric.volatile && <Badge variant="muted" className="ml-2">volatile</Badge>}
            </TD>
            <TD className="max-w-md break-all font-mono text-xs text-white">{formatMetric(metric)}</TD>
            <TD className="text-xs">{metric.unit ?? ""}</TD>
            <TD className="text-right font-mono text-xs">{metric.n === undefined ? "" : num(metric.n)}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}

export function Figures({ urls }: { urls: string[] }) {
  if (!urls.length) return null;
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-2">
      {urls.map((u) => (
        <figure key={u} className="overflow-hidden rounded-xl border border-white/6 bg-white p-2">
          <img src={u} alt={u.split("/").pop()} loading="lazy" className="w-full" />
          <figcaption className="px-1 pt-1 text-xs text-slate-500">{u.split("/").pop()}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function CriteriaBadge({ env }: { env: Envelope }) {
  const crit = criteriaSummary(env);
  if (!crit) return <Badge variant="muted">no pre-registered criteria</Badge>;
  const [passed, total] = crit;
  const variant = passed === total ? "approve" : passed === 0 ? "decline" : "stepup";
  return (
    <Badge variant={variant}>
      {passed} of {total} criteria met
    </Badge>
  );
}

export const ACTION_STYLE: Record<Action, { label: string; variant: "approve" | "stepup" | "decline"; Icon: typeof CheckCircle2 }> = {
  approve: { label: "Approve", variant: "approve", Icon: CheckCircle2 },
  step_up: { label: "Step up", variant: "stepup", Icon: ShieldAlert },
  decline: { label: "Decline", variant: "decline", Icon: Ban },
};

export function DecisionBadge({ action, className }: { action: Action; className?: string }) {
  const { label, variant, Icon } = ACTION_STYLE[action];
  return (
    <Badge variant={variant} className={cn("px-3 py-1 text-sm", className)}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Badge>
  );
}

export function LayerLight({ state, layer, name }: { state: LayerState; layer: string; name: string }) {
  const style = {
    fired: "border-decline/40 bg-decline/10 text-decline",
    passed: "border-approve/25 bg-approve/6 text-approve",
    not_run: "border-white/6 bg-white/2 text-slate-500",
  }[state];
  const dot = { fired: "bg-decline animate-pulse-dot", passed: "bg-approve", not_run: "bg-slate-600" }[state];
  return (
    <div className={cn("rounded-lg border px-3 py-2", style)} title={name}>
      <div className="flex items-center gap-2 text-xs font-semibold">
        <span className={cn("h-2 w-2 rounded-full", dot)} />
        {layer}
        <span className="font-normal opacity-80">{state === "not_run" ? "not run" : state}</span>
      </div>
      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">{name}</p>
    </div>
  );
}

export const chartTheme = {
  grid: "#94a3b81a",
  axis: "#64748b",
  tooltip: {
    contentStyle: {
      background: "#0a0f1a",
      border: "1px solid #ffffff1a",
      borderRadius: 12,
      fontSize: 12,
      color: "#e2e8f0",
    },
    itemStyle: { color: "#e2e8f0" },
    labelStyle: { color: "#94a3b8" },
  },
};
