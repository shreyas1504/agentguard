import { motion } from "framer-motion";
import { ArrowRight, BarChart3, Calculator, ChevronDown, Droplets, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CriteriaBadge, EmptyState, Limitations, PageHeader, Provenance, Section } from "@/components/shared";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useBundle } from "@/lib/data";
import { short } from "@/lib/format";
import { area, fileName } from "@/lib/lab";
import type { ResultFile } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGES = [
  {
    to: "/lab/leaky-vs-honest",
    Icon: Droplets,
    title: "Leaky vs honest evaluation",
    text: "How much a leaky split inflates PR-AUC, and which leak did it (M1).",
  },
  {
    to: "/lab/leaderboard",
    Icon: BarChart3,
    title: "Model leaderboard",
    text: "Five model families on the same time split, with bootstrap intervals (M3).",
  },
  {
    to: "/lab/decision",
    Icon: Calculator,
    title: "Decision lab",
    text: "Approve, step up or decline by expected cost. Change the costs, see the cut-offs move (M4).",
  },
  {
    to: "/lab/queue",
    Icon: Users,
    title: "Queue simulator",
    text: "Which alerts analysts should work first when they cannot work them all (M5).",
  },
];

function Row({ f }: { f: ResultFile }) {
  const [open, setOpen] = useState(false);
  const env = f.envelope;
  return (
    <>
      <TR className="cursor-pointer" onClick={() => setOpen((o) => !o)}>
        <TD className="font-mono text-xs text-white">
          <span className="inline-flex items-center gap-1.5">
            <ChevronDown className={cn("h-3.5 w-3.5 text-slate-500 transition-transform", open && "rotate-180")} />
            {fileName(f.path)}
          </span>
        </TD>
        <TD className="text-xs">{env.task}</TD>
        <TD className="text-xs">{env.data_kind}</TD>
        <TD>
          <CriteriaBadge env={env} />
        </TD>
        <TD className="font-mono text-xs">{env.provenance.seed}</TD>
        <TD className="font-mono text-xs">{short(env.provenance.git_sha, 7)}</TD>
      </TR>
      {open && (
        <tr>
          <td colSpan={6} className="bg-white/2 px-4 py-4">
            <Provenance env={env} path={f.path} />
            <Limitations env={env} />
          </td>
        </tr>
      )}
    </>
  );
}

export function Lab() {
  const { files } = useBundle();
  const lab = files.filter((f) => area(f.path) === "lab");
  return (
    <>
      <PageHeader eyebrow="Fraud lab" title="The evidence base under AgentGuard">
        Each experiment fixes one way fraud systems fail and states its success criteria before it
        runs. The table reads every file in results/lab; the pages go into each one.
      </PageHeader>
      <Section className="pt-0">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PAGES.map(({ to, Icon, title, text }, k) => (
            <motion.div key={to} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k / 16 }}>
              <Link to={to} className="group block h-full">
                <Card className="flex h-full flex-col p-5 transition-all group-hover:border-brand/30 group-hover:shadow-glow">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/10 text-brand-soft">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 font-semibold text-white">{title}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-400">{text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-soft">
                    Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </Section>
      <Section title="Every lab results file" description="Click a row for its provenance and the limitations it states.">
        {lab.length ? (
          <Table>
            <THead>
              <tr>
                <TH>File</TH>
                <TH>Task</TH>
                <TH>Data</TH>
                <TH>Pre-registered criteria</TH>
                <TH>Seed</TH>
                <TH>Git</TH>
              </tr>
            </THead>
            <TBody>
              {lab.map((f) => (
                <Row key={f.path} f={f} />
              ))}
            </TBody>
          </Table>
        ) : (
          <EmptyState experiment="make reproduce" />
        )}
      </Section>
    </>
  );
}
