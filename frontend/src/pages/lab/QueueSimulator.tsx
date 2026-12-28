import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  Legend,
  Line,
  LineChart,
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
  PageHeader,
  Provenance,
  Section,
} from "@/components/shared";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useBundle } from "@/lib/data";
import { formatMetric, humanize, num, usd } from "@/lib/format";
import { byExperiment, figureUrls, queueRows, staffingRows } from "@/lib/lab";

const LINES: Record<string, string> = { fifo: "#64748b", probability: "#22d3ee", expected_loss: "#34d399" };

export function QueueSimulator() {
  const { files, figures } = useBundle();
  const file = byExperiment(files, "m5_queue")[0];

  return (
    <>
      <PageHeader eyebrow="Fraud lab · M5" title="Queue simulator: which alert first?">
        Alerts arrive faster than analysts can work them. First in, first out ignores what is at
        stake; ranking by fraud probability ignores the amount; ranking by expected loss weighs
        both. The simulation is a discrete-event queue with alerts that expire.
      </PageHeader>
      {!file ? (
        <Section className="pt-0">
          <EmptyState experiment="experiments/m05_queue.py" />
        </Section>
      ) : (
        <Body file={file} figures={figures} />
      )}
    </>
  );
}

function Body({ file, figures }: { file: ReturnType<typeof byExperiment>[number]; figures: string[] }) {
  const env = file.envelope;
  const gains = queueRows(env).map(({ utilisation, metric }) => {
    const v = metric.value as number;
    return {
      utilisation: `${utilisation}x`,
      value: v,
      err: typeof metric.ci_low === "number" && typeof metric.ci_high === "number" ? [v - metric.ci_low, metric.ci_high - v] : [0, 0],
      metric,
    };
  });
  const curve = staffingRows(env);
  const policies = curve.length ? Object.keys(curve[0]).filter((k) => k !== "analysts") : [];

  return (
    <>
      <Section className="pt-0">
        <CriteriaBadge env={env} />
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <p className="text-sm font-semibold text-white">Fraud dollars caught by analysts on staff</p>
            <p className="mt-1 text-xs text-slate-500">Each line is a queue ordering policy.</p>
            <div className="mt-4 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={curve} margin={{ right: 16 }}>
                  <CartesianGrid stroke={chartTheme.grid} />
                  <XAxis dataKey="analysts" stroke={chartTheme.axis} />
                  <YAxis tickFormatter={(v: number) => usd(v)} stroke={chartTheme.axis} width={88} />
                  <Tooltip
                    {...chartTheme.tooltip}
                    labelFormatter={(v: number) => `${v} analysts`}
                    formatter={(v: number, n: string) => [usd(v), humanize(n)]}
                  />
                  <Legend formatter={(v: string) => humanize(v)} />
                  {policies.map((p) => (
                    <Line isAnimationActive={false} key={p} dataKey={p} stroke={LINES[p] ?? "#a78bfa"} strokeWidth={2} dot={{ r: 3 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold text-white">Gain of expected-loss ordering over first in, first out</p>
            <p className="mt-1 text-xs text-slate-500">By utilisation (arrivals over capacity); bars show 95 percent intervals.</p>
            <div className="mt-4 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gains}>
                  <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                  <XAxis dataKey="utilisation" stroke={chartTheme.axis} />
                  <YAxis stroke={chartTheme.axis} />
                  <Tooltip {...chartTheme.tooltip} cursor={{ fill: "#ffffff08" }} formatter={(v: number) => num(v)} />
                  <Bar isAnimationActive={false} dataKey="value" fill="#34d399" radius={[6, 6, 0, 0]}>
                    <ErrorBar dataKey="err" stroke="#e2e8f0" width={6} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </Section>
      <Section title="Gain by utilisation">
        <Table>
          <THead>
            <tr>
              <TH>Utilisation</TH>
              <TH>Gain over first in, first out [interval]</TH>
              <TH className="text-right">n</TH>
            </tr>
          </THead>
          <TBody>
            {gains.map((g) => (
              <TR key={g.utilisation}>
                <TD className="font-mono text-xs text-white">{g.utilisation}</TD>
                <TD className="font-mono text-xs">{formatMetric(g.metric)}</TD>
                <TD className="text-right font-mono text-xs">{g.metric.n === undefined ? "" : num(g.metric.n)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <Figures urls={figureUrls(env, figures)} />
        <div className="mt-5">
          <Provenance env={env} path={file.path} />
        </div>
        <Limitations env={env} />
      </Section>
    </>
  );
}
