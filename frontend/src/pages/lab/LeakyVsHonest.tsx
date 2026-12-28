import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ErrorBar, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  chartTheme,
  CriteriaBadge,
  EmptyState,
  Figures,
  Limitations,
  MetricTable,
  PageHeader,
  Provenance,
  Section,
  Stat,
} from "@/components/shared";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useBundle } from "@/lib/data";
import { formatMetric, num } from "@/lib/format";
import { byExperiment, figureUrls, fileName, metricRows } from "@/lib/lab";
import type { Metric } from "@/lib/types";

const TABLE = [
  "leaky_pr_auc",
  "honest_pr_auc",
  "inflation_pr_auc",
  "honest_gbm_pr_auc",
  "trivial_prior_pr_auc",
  "honest_precision_at_val_threshold",
  "honest_recall_at_val_threshold",
  "test_rows_in_honest_fit",
];

type AblationRow = { step?: number; field: string; fix?: string; delta: number; pr_auc_before?: number; pr_auc_after?: number };

function bar(name: string, m: Metric | undefined) {
  const v = (m?.value as number) ?? 0;
  return {
    name,
    value: v,
    err: typeof m?.ci_low === "number" && typeof m?.ci_high === "number" ? [v - m.ci_low, m.ci_high - v] : [0, 0],
  };
}

export function LeakyVsHonest() {
  const { files, figures } = useBundle();
  const found = byExperiment(files, "m1_leaky_vs_honest");
  const [path, setPath] = useState<string>("");
  const file = found.find((f) => f.path === path) ?? found[0];

  return (
    <>
      <PageHeader eyebrow="Fraud lab · M1" title="Leaky vs honest evaluation">
        The same model scored two ways: a leaky evaluation (random split, label-derived fields, scaler
        fit on everything) and an honest one (time split, no leaked fields). The gap is the
        inflation; the ablation says how much each leak contributed.
      </PageHeader>
      {!file ? (
        <Section className="pt-0">
          <EmptyState experiment="experiments/m01_leaky_vs_honest.py" />
        </Section>
      ) : (
        <Body file={file} found={found} figures={figures} onPick={setPath} />
      )}
    </>
  );
}

function Body({
  file,
  found,
  figures,
  onPick,
}: {
  file: (typeof found)[number];
  found: ReturnType<typeof byExperiment>;
  figures: string[];
  onPick: (p: string) => void;
}) {
  const env = file.envelope;
  const m = env.metrics;
  const ablation = (m.ablation?.value as AblationRow[] | undefined) ?? [];
  const chart = [
    bar("Leaky", m.leaky_pr_auc),
    bar("Honest", m.honest_pr_auc),
    bar("Trivial prior", m.trivial_prior_pr_auc),
  ];
  return (
    <>
      <Section className="pt-0">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={file.path} onChange={(e) => onPick(e.target.value)} className="w-80">
            {found.map((f) => (
              <option key={f.path} value={f.path}>
                {fileName(f.path)} ({f.envelope.data_kind})
              </option>
            ))}
          </Select>
          <CriteriaBadge env={env} />
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <Stat label="Leaky PR-AUC" tone="decline" value={num(m.leaky_pr_auc?.value)} sub={formatMetric(m.leaky_pr_auc)} />
          <Stat label="Honest PR-AUC" tone="approve" value={num(m.honest_pr_auc?.value)} sub={formatMetric(m.honest_pr_auc)} />
          <Stat label="Inflation" tone="stepup" value={num(m.inflation_pr_auc?.value)} sub={formatMetric(m.inflation_pr_auc)} />
        </div>
      </Section>
      <Section>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <p className="text-sm font-semibold text-white">PR-AUC with 95 percent intervals</p>
            <div className="mt-4 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                  <XAxis dataKey="name" stroke={chartTheme.axis} />
                  <YAxis domain={[0, 1]} stroke={chartTheme.axis} />
                  <Tooltip {...chartTheme.tooltip} cursor={{ fill: "#ffffff08" }} formatter={(v: number) => num(v)} />
                  <Bar isAnimationActive={false} dataKey="value" radius={[6, 6, 0, 0]}>
                    {chart.map((c, k) => (
                      <Cell key={c.name} fill={["#fb7185", "#34d399", "#64748b"][k]} />
                    ))}
                    <ErrorBar dataKey="err" stroke="#e2e8f0" width={6} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          {ablation.length > 0 && (
            <Card className="p-5">
              <p className="text-sm font-semibold text-white">Ablation: PR-AUC removed by each leak</p>
              <div className="mt-4 h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ablation} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
                    <XAxis type="number" stroke={chartTheme.axis} />
                    <YAxis type="category" dataKey="field" width={140} stroke={chartTheme.axis} />
                    <Tooltip {...chartTheme.tooltip} cursor={{ fill: "#ffffff08" }} formatter={(v: number) => num(v)} />
                    <Bar isAnimationActive={false} dataKey="delta" fill="#22d3ee" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>
      </Section>
      {ablation.length > 0 && (
        <Section title="Ablation, one leak removed at a time">
          <Table>
            <THead>
              <tr>
                <TH>Step</TH>
                <TH>Leak</TH>
                <TH>Fix</TH>
                <TH className="text-right">PR-AUC before</TH>
                <TH className="text-right">after</TH>
                <TH className="text-right">delta</TH>
              </tr>
            </THead>
            <TBody>
              {ablation.map((r) => (
                <TR key={r.field}>
                  <TD className="font-mono text-xs">{r.step ?? ""}</TD>
                  <TD className="font-mono text-xs text-white">{r.field}</TD>
                  <TD className="text-xs">{r.fix ?? ""}</TD>
                  <TD className="text-right font-mono text-xs">{num(r.pr_auc_before)}</TD>
                  <TD className="text-right font-mono text-xs">{num(r.pr_auc_after)}</TD>
                  <TD className="text-right font-mono text-xs text-stepup">{num(r.delta)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Section>
      )}
      <Section title="All headline metrics">
        <MetricTable rows={metricRows(env, TABLE)} />
        <Figures urls={figureUrls(env, figures)} />
        <div className="mt-5">
          <Provenance env={env} path={file.path} />
        </div>
        <Limitations env={env} />
      </Section>
    </>
  );
}
