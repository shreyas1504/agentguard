import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useArena, useBundle } from "@/lib/data";
import { actionThresholds, costCurve } from "@/lib/costs";
import { formatMetric, humanize, num, pct, usd } from "@/lib/format";
import { byExperiment, datasets, decisionRows, figureUrls, fileName, metricRows } from "@/lib/lab";
import type { Costs } from "@/lib/types";

const COLORS = { approve: "#34d399", step_up: "#fbbf24", decline: "#fb7185" };

type Knob = { key: keyof Costs | "amount"; label: string; max: number; step: number; fmt: (v: number) => string };

const KNOBS: Knob[] = [
  { key: "amount", label: "Payment amount", max: 5000, step: 5, fmt: (v) => usd(v) },
  { key: "review_cost", label: "Cost of a step-up review", max: 50, step: 1, fmt: (v) => usd(v, 2) },
  { key: "friction_cost", label: "Friction cost to a good customer", max: 50, step: 1, fmt: (v) => usd(v, 2) },
  { key: "decline_cost", label: "Cost of declining a good customer", max: 300, step: 5, fmt: (v) => usd(v, 2) },
  { key: "step_up_catch_rate", label: "Share of fraud a step-up stops", max: 1, step: 1 / 100, fmt: (v) => pct(v, 0) },
];

const DEFAULT_AMOUNT = 250;

function Simulator({ base }: { base: Costs }) {
  const [over, setOver] = useState<Partial<Record<Knob["key"], number>>>({});
  const amount = over.amount ?? DEFAULT_AMOUNT;
  const costs: Costs = { ...base, ...over } as Costs;
  const th = actionThresholds(costs, amount);
  const curve = useMemo(() => costCurve(costs, amount, 100), [costs, amount]);
  const stepUpBand = th.decline > th.step_up;

  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <Card className="space-y-5 p-5">
        {KNOBS.map((k) => {
          const v = k.key === "amount" ? amount : (costs[k.key] as number);
          return (
            <div key={k.key}>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">{k.label}</span>
                <span className="font-mono text-white">{k.fmt(v)}</span>
              </div>
              <Slider
                aria-label={k.label}
                min={0}
                max={k.max}
                step={k.step}
                value={[v]}
                onValueChange={([x]) => setOver((o) => ({ ...o, [k.key]: x }))}
                className="mt-2"
              />
            </div>
          );
        })}
        <Button variant="secondary" className="w-full" onClick={() => setOver({})}>
          <RotateCcw className="h-4 w-4" /> Reset to the project's cost assumptions
        </Button>
      </Card>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Approve below" tone="approve" value={pct(th.step_up, 1)} sub="fraud probability" />
          <Stat
            label="Step up between"
            tone="stepup"
            value={stepUpBand ? `${pct(th.step_up, 1)} to ${pct(th.decline, 1)}` : "never"}
            sub={stepUpBand ? "fraud probability" : "step-up is never the cheapest action here"}
          />
          <Stat label="Decline from" tone="decline" value={pct(th.decline, 1)} sub="fraud probability" />
        </div>
        <Card className="p-5">
          <p className="text-sm font-semibold text-white">Expected cost of each action by fraud probability</p>
          <p className="mt-1 text-xs text-slate-500">
            The firewall takes whichever line is lowest. Cut-offs are computed exactly, the same way the
            Python policy computes them.
          </p>
          <div className="mt-4 h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curve} margin={{ right: 16 }}>
                <CartesianGrid stroke={chartTheme.grid} />
                <ReferenceArea x1={0} x2={th.step_up} fill={`${COLORS.approve}10`} />
                {stepUpBand && <ReferenceArea x1={th.step_up} x2={th.decline} fill={`${COLORS.step_up}10`} />}
                <ReferenceArea x1={th.decline} x2={1} fill={`${COLORS.decline}10`} />
                <XAxis
                  dataKey="p"
                  type="number"
                  domain={[0, 1]}
                  tickFormatter={(v: number) => pct(v, 0)}
                  stroke={chartTheme.axis}
                />
                <YAxis tickFormatter={(v: number) => usd(v)} stroke={chartTheme.axis} width={72} />
                <Tooltip
                  {...chartTheme.tooltip}
                  labelFormatter={(v: number) => `fraud probability ${pct(v, 0)}`}
                  formatter={(v: number, name: string) => [usd(v, 2), humanize(name)]}
                />
                <Legend formatter={(v: string) => humanize(v)} />
                {th.step_up < 1 && <ReferenceLine x={th.step_up} stroke={COLORS.step_up} strokeDasharray="4 4" />}
                {th.decline < 1 && <ReferenceLine x={th.decline} stroke={COLORS.decline} strokeDasharray="4 4" />}
                {(["approve", "step_up", "decline"] as const).map((a) => (
                  <Line key={a} type="linear" dataKey={a} stroke={COLORS[a]} strokeWidth={2} dot={false} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function DecisionLab() {
  const arena = useArena();
  const { files, figures } = useBundle();
  const choices = useMemo(
    () =>
      byExperiment(files, "m4_decision").flatMap((f) =>
        datasets(f.envelope, "_three_way_cost_per_10k").map((ds) => ({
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
      <PageHeader eyebrow="Fraud lab · M4" title="Decision lab: three actions, one cost model">
        A fraud score is not a decision. AgentGuard approves, asks for a step-up check or declines,
        whichever has the lowest expected cost. Move the costs and watch the cut-offs move.
      </PageHeader>
      <Section className="pt-0">
        {arena?.baseCosts ? <Simulator base={arena.baseCosts} /> : <EmptyState experiment="python -m scripts.web_arena --seed 42" />}
      </Section>
      <Section
        title="Measured on held-out data"
        description="What each policy actually cost per 10,000 payments on the test split, from the M4 results files."
      >
        {!choice ? (
          <EmptyState experiment="experiments/m04_decision.py" />
        ) : (
          <Measured choice={choice} choices={choices} figures={figures} onPick={setKey} />
        )}
      </Section>
    </>
  );
}

function Measured({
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
  const rows = decisionRows(env, ds);
  const chart = rows.map((r) => ({ policy: humanize(r.policy), value: r.metric.value as number }));
  const best = Math.min(...chart.map((c) => c.value));
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={choice.key} onChange={(e) => onPick(e.target.value)} className="w-96">
          {choices.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </Select>
        <CriteriaBadge env={env} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm font-semibold text-white">Cost per 10,000 payments (USD)</p>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
                <XAxis type="number" tickFormatter={(v: number) => usd(v)} stroke={chartTheme.axis} />
                <YAxis type="category" dataKey="policy" width={150} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} cursor={{ fill: "#ffffff08" }} formatter={(v: number) => usd(v)} />
                <Bar isAnimationActive={false} dataKey="value" radius={[0, 6, 6, 0]}>
                  {chart.map((c) => (
                    <Cell key={c.policy} fill={c.value === best ? "#34d399" : "#22d3ee"} fillOpacity={c.value === best ? 1 : 0.5} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <div>
          <Table>
            <THead>
              <tr>
                <TH>Policy</TH>
                <TH>Cost per 10k [interval]</TH>
              </tr>
            </THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.policy}>
                  <TD className="text-white">{humanize(r.policy)}</TD>
                  <TD className="font-mono text-xs">{formatMetric(r.metric)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <div className="mt-4">
            <MetricTable
              rows={metricRows(env, [
                `${ds}_saving_per_10k`,
                `${ds}_saving_vs_two_way_expected_cost_per_10k`,
                `${ds}_step_ups_per_10k`,
                `${ds}_chosen_calibrator`,
              ])}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Step-ups per 10,000 payments: {num(env.metrics[`${ds}_step_ups_per_10k`]?.value)}.
          </p>
        </div>
      </div>
      <Figures urls={figureUrls(env, figures)} />
      <div className="mt-5">
        <Provenance env={env} path={choice.file.path} />
      </div>
      <Limitations env={env} />
    </>
  );
}
