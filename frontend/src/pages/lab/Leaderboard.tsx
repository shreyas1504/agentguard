import { Trophy } from "lucide-react";
import { useMemo, useState } from "react";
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
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useBundle } from "@/lib/data";
import { formatMetric, num } from "@/lib/format";
import { byExperiment, datasets, figureUrls, fileName, leaderboardRows, metricRows } from "@/lib/lab";

export function Leaderboard() {
  const { files, figures } = useBundle();
  const choices = useMemo(
    () =>
      byExperiment(files, "m3_leaderboard").flatMap((f) =>
        datasets(f.envelope, "_pr_auc", ["prior_floor"]).map((ds) => ({
          key: `${f.path}::${ds}`,
          label: `${ds} (${fileName(f.path)}, ${f.envelope.data_kind})`,
          file: f,
          ds,
        })),
      ),
    [files],
  );
  const [key, setKey] = useState("");
  const choice = choices.find((c) => c.key === key) ?? choices[0];

  return (
    <>
      <PageHeader eyebrow="Fraud lab · M3" title="Cross-dataset model leaderboard">
        Five model families on the same time-split data, ranked by PR-AUC with bootstrap confidence
        intervals. Recall at a fixed false-positive rate and cost per 10,000 payments say what the
        ranking means in practice.
      </PageHeader>
      {!choice ? (
        <Section className="pt-0">
          <EmptyState experiment="experiments/m03_leaderboard.py" />
        </Section>
      ) : (
        <Body choice={choice} choices={choices} figures={figures} onPick={setKey} />
      )}
    </>
  );
}

function Body({
  choice,
  choices,
  figures,
  onPick,
}: {
  choice: { key: string; file: ReturnType<typeof byExperiment>[number]; ds: string };
  choices: { key: string; label: string }[];
  figures: string[];
  onPick: (k: string) => void;
}) {
  const env = choice.file.envelope;
  const ds = choice.ds;
  const rows = leaderboardRows(env, ds);
  const winner = env.metrics[`${ds}_winner`]?.value as string | undefined;
  const chart = rows.map((r) => {
    const v = (r.pr_auc?.value as number) ?? 0;
    const lo = r.pr_auc?.ci_low;
    const hi = r.pr_auc?.ci_high;
    return { model: r.model, value: v, err: typeof lo === "number" && typeof hi === "number" ? [v - lo, hi - v] : [0, 0] };
  });
  return (
    <>
      <Section className="pt-0">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={choice.key} onChange={(e) => onPick(e.target.value)} className="w-96">
            {choices.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>
          <CriteriaBadge env={env} />
          {winner && (
            <Badge variant="approve" className="px-3 py-1 text-sm">
              <Trophy className="h-3.5 w-3.5" /> Winner on {ds}: {winner}
            </Badge>
          )}
        </div>
      </Section>
      <Section>
        <Card className="p-5">
          <p className="text-sm font-semibold text-white">PR-AUC by model, 95 percent bootstrap intervals</p>
          <div className="mt-4 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ left: 24, right: 24 }}>
                <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
                <XAxis type="number" domain={[0, 1]} stroke={chartTheme.axis} />
                <YAxis type="category" dataKey="model" width={130} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} cursor={{ fill: "#ffffff08" }} formatter={(v: number) => num(v)} />
                <Bar isAnimationActive={false} dataKey="value" radius={[0, 6, 6, 0]}>
                  {chart.map((c) => (
                    <Cell key={c.model} fill={c.model === winner ? "#34d399" : "#22d3ee"} fillOpacity={c.model === winner ? 1 : 0.6} />
                  ))}
                  <ErrorBar dataKey="err" stroke="#e2e8f0" width={6} direction="x" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Section>
      <Section title="Leaderboard">
        <Table>
          <THead>
            <tr>
              <TH>#</TH>
              <TH>Model</TH>
              <TH>PR-AUC [interval]</TH>
              <TH>Recall at 1 percent FPR</TH>
              <TH>Cost per 10k (USD)</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((r, k) => (
              <TR key={r.model}>
                <TD className="font-mono text-xs">{k + 1}</TD>
                <TD className="font-medium text-white">
                  {r.model} {r.model === winner && <Trophy className="ml-1 inline h-3.5 w-3.5 text-approve" />}
                </TD>
                <TD className="font-mono text-xs">{formatMetric(r.pr_auc)}</TD>
                <TD className="font-mono text-xs">{formatMetric(r.recall_at_1pct_fpr)}</TD>
                <TD className="font-mono text-xs">{formatMetric(r.cost_per_10k)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <div className="mt-5">
          <MetricTable
            rows={metricRows(env, [`${ds}_prior_floor_pr_auc`, `${ds}_rank_stability_mean_tau`, "bootstrap_ci_coverage"])}
          />
        </div>
        <Figures urls={figureUrls(env, figures)} />
        <div className="mt-5">
          <Provenance env={env} path={choice.file.path} />
        </div>
        <Limitations env={env} />
      </Section>
    </>
  );
}
