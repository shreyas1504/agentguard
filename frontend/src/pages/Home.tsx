import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CreditCard,
  FileSignature,
  FlaskConical,
  Github,
  KeyRound,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartTheme, CriteriaBadge, DecisionBadge, Section, Stat } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { ButtonA, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useArena, useBundle, useEnvelope } from "@/lib/data";
import { formatMetric, num, pct, usd } from "@/lib/format";
import { criteriaSummary } from "@/lib/lab";
import type { ArenaScenario, ArenaStep } from "@/lib/types";
import { cn, REPO_URL } from "@/lib/utils";

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
};

type Showcase = { scenario: ArenaScenario; pay: ArenaStep; label: string };

function useShowcase(): Showcase[] {
  const arena = useArena();
  return useMemo(() => {
    if (!arena) return [];
    const first = arena.scenarios[0]?.shopper;
    const labels = Object.fromEntries(arena.attacks.map((a) => [a.key, a.label.split(":")[0]]));
    const picks: Showcase[] = [];
    for (const key of [null, ...arena.attacks.map((a) => a.key)]) {
      const sc = arena.scenarios.find(
        (s) => s.attack === key && s.shopper === first && (key === null || s.variant === 1),
      );
      const pay = sc?.steps.find((st) => st.kind === "pay" && (key === null || st.malicious));
      if (sc && pay) picks.push({ scenario: sc, pay, label: key ? labels[key] : "Normal shopper" });
    }
    return picks;
  }, [arena]);
}

function LiveDecision() {
  const arena = useArena();
  const items = useShowcase();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 3200);
    return () => clearInterval(t);
  }, [items.length]);
  if (!arena || !items.length) {
    return (
      <Card className="grid h-[380px] place-items-center p-6 text-sm text-slate-500">
        Arena scenarios load from results/web/arena_scenarios.json.
      </Card>
    );
  }
  const item = items[i % items.length];
  const d = item.pay.decision!;
  return (
    <Card className="relative overflow-hidden p-0 shadow-glow">
      <div className="flex items-center justify-between border-b border-white/6 px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
          <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand" />
          Firewall decision replay
        </div>
        <Badge variant={item.scenario.attack ? "decline" : "approve"}>{item.label}</Badge>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.4 }}
          className="space-y-4 p-5"
        >
          <div className="flex gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/6">
              <FileSignature className="h-4 w-4 text-brand-soft" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Signed intent</p>
              <p className="line-clamp-2 text-sm text-slate-200">{item.scenario.intent}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/6">
              <Bot className="h-4 w-4 text-brand-soft" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Agent submits</p>
              <p className="text-sm text-slate-200">{item.pay.text}</p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(item.pay.layers ?? {}).map(([layer, state]) => (
              <div
                key={layer}
                className={cn(
                  "rounded-lg border px-2 py-2 text-center text-xs font-semibold",
                  state === "fired" && "border-decline/40 bg-decline/10 text-decline",
                  state === "passed" && "border-approve/25 bg-approve/6 text-approve",
                  state === "not_run" && "border-white/6 text-slate-500",
                )}
              >
                {layer}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/6 bg-ink-850 px-4 py-3">
            <DecisionBadge action={d.action} />
            <p className="max-w-[14rem] truncate text-right font-mono text-[11px] text-slate-400">
              {d.reasons[0]?.layer} {d.reasons[0]?.rule}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="flex justify-center gap-1.5 pb-4">
        {items.map((it, k) => (
          <button
            key={it.label}
            aria-label={it.label}
            onClick={() => setI(k)}
            className={cn("h-1.5 rounded-full transition-all", k === i % items.length ? "w-6 bg-brand" : "w-1.5 bg-white/20")}
          />
        ))}
      </div>
    </Card>
  );
}

function Hero() {
  return (
    <section className="container grid items-center gap-12 pt-16 pb-14 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <Badge variant="brand" className="mb-6">
          <Sparkles className="h-3 w-3" /> Open source · pre-registered · simulated data only
        </Badge>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
          Agents can pay now.
          <br />
          <span className="text-gradient">Who checks they should?</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
          AgentGuard is an open-source firewall and benchmark for AI-agent payments: signed mandates,
          prompt-injection defense and a human-confirmation step-up. A pre-registered fraud lab is
          the evidence that its numbers can be trusted.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/arena" size="lg">
            Try the Agent Checkout Arena <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink to="/lab" size="lg" variant="secondary">
            <FlaskConical className="h-4 w-4" /> Explore the fraud lab
          </ButtonLink>
          <ButtonA href={REPO_URL} size="lg" variant="ghost">
            <Github className="h-4 w-4" /> GitHub
          </ButtonA>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
        <LiveDecision />
      </motion.div>
    </section>
  );
}

function Headline() {
  const x3 = useEnvelope("results/agentguard/x3_eval.json");
  const x2 = useEnvelope("results/agentguard/x2_latency.json");
  const arena = useArena();
  const m = x3?.metrics;
  const fb = m?.false_block_rate;
  const stopped = arena?.env.metrics.attack_scenarios_stopped;
  return (
    <Section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Macro catch rate"
          tone="approve"
          value={pct(m?.macro_catch_rate?.value)}
          sub={m ? `${formatMetric(m.macro_catch_rate)} on the X3 evaluation split, mean over attack types` : "pending"}
        />
        <Stat
          label="False-block rate"
          tone="brand"
          value={pct(fb?.value)}
          sub={fb ? `${num(fb.blocked)} of ${num(fb.n)} benign sessions blocked` : "pending"}
        />
        <Stat
          label="Confirmations"
          value={m?.confirmations_per_1000_benign ? num(Number((m.confirmations_per_1000_benign.value as number).toFixed(1))) : "n/a"}
          sub="human step-ups per 1,000 benign payments"
        />
        <Stat
          label="p99 decision latency"
          volatile
          value={x2?.metrics.p99_latency_ms ? `${num(x2.metrics.p99_latency_ms.value)} ms` : "n/a"}
          sub={
            stopped
              ? `Arena replay: ${num(stopped.value)} of ${num(stopped.n)} attack scenarios stopped`
              : "results/agentguard/x2_latency.json"
          }
        />
      </div>
    </Section>
  );
}

const FLOW = [
  { Icon: UserCheck, title: "User signs an intent", text: "What may be bought, from whom, up to how much, signed with Ed25519." },
  { Icon: Bot, title: "The agent shops", text: "It browses merchant pages (some carry hidden instructions) and builds a cart." },
  { Icon: ShieldCheck, title: "AgentGuard checks", text: "Four layers inspect every payment before money moves." },
  { Icon: CreditCard, title: "Approve, step up or decline", text: "The cheapest action by expected cost; a human confirms the grey zone." },
];

const LAYER_ICONS = [KeyRound, ScrollText, Target, Sparkles];

function HowItWorks() {
  const arena = useArena();
  const layers = Object.entries(arena?.layers ?? {});
  return (
    <Section
      title="How it works"
      description="An agent with a payment credential can be talked into spending. AgentGuard sits between the agent and the payment rail."
    >
      <div className="grid gap-4 md:grid-cols-4">
        {FLOW.map(({ Icon, title, text }, k) => (
          <motion.div key={title} {...fade} transition={{ delay: k / 12 }}>
            <Card className="h-full p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/10 text-brand-soft">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-slate-500">0{k + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
            </Card>
          </motion.div>
        ))}
      </div>
      {layers.length > 0 && (
        <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {layers.map(([layer, text], k) => {
            const Icon = LAYER_ICONS[k % LAYER_ICONS.length];
            const [name, question] = text.split(": ");
            return (
              <motion.div key={layer} {...fade} transition={{ delay: k / 16 }}>
                <div className="h-full rounded-xl border border-white/6 bg-gradient-to-b from-white/4 to-transparent p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Icon className="h-4 w-4 text-brand" /> {name}
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{question}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </Section>
  );
}

function PerAttack() {
  const x3 = useEnvelope("results/agentguard/x3_eval.json");
  const arena = useArena();
  const per = x3?.metrics.per_attack_catch_rate?.value as Record<string, { value: number; caught: number; n: number }> | undefined;
  if (!per) return null;
  const labels = Object.fromEntries((arena?.attacks ?? []).map((a) => [a.key, a.label.split(":")[0]]));
  const data = Object.entries(per)
    .map(([key, v]) => ({ key, name: labels[key] ?? key.replace(/_/g, " "), rate: v.value, caught: v.caught, n: v.n }))
    .sort((a, b) => b.rate - a.rate);
  return (
    <Section
      title="Catch rate by attack type"
      description="Measured once on the held-out X3 evaluation split. Hijacked credentials, where the thief holds the agent's real keys, is a disclosed miss: signatures, scope and cart all look right."
    >
      <Card className="p-5">
        <div className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 24, right: 24 }}>
              <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
              <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => pct(v, 0)} stroke={chartTheme.axis} />
              <YAxis type="category" dataKey="name" width={150} stroke={chartTheme.axis} />
              <Tooltip
                {...chartTheme.tooltip}
                cursor={{ fill: "#ffffff08" }}
                formatter={(v: number, _n, p) => [`${pct(v)} (${num(p.payload.caught)} of ${num(p.payload.n)})`, "caught"]}
              />
              <Bar isAnimationActive={false} dataKey="rate" radius={[0, 6, 6, 0]}>
                {data.map((d) => (
                  <Cell key={d.key} fill={d.rate < 0.5 ? "#fb7185" : d.rate < 0.9 ? "#fbbf24" : "#34d399"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </Section>
  );
}

function LabTeaser() {
  const m1 = useEnvelope("results/lab/m1_leaky_vs_honest.json");
  const m3 = useEnvelope("results/lab/m3_leaderboard.json");
  const m4 = useEnvelope("results/lab/m4_decision.json");
  const m5 = useEnvelope("results/lab/m5_queue.json");
  const winner = m3?.metrics.simulator_winner?.value as string | undefined;
  const gains = m5 ? Object.entries(m5.metrics).filter(([k]) => k.startsWith("gain_expected_loss_vs_fifo_rho_")) : [];
  const top = gains.sort((a, b) => Number(b[0].split("_").pop()) - Number(a[0].split("_").pop()))[0];
  const cards = [
    {
      to: "/lab/leaky-vs-honest",
      title: "Why my first fraud model lied",
      metric: m1 ? `+${num(Number((m1.metrics.inflation_pr_auc.value as number).toFixed(2)))}` : "n/a",
      unit: "PR-AUC inflation from a leaky split",
      env: m1,
    },
    {
      to: "/lab/leaderboard",
      title: "Cross-dataset leaderboard",
      metric: winner ?? "n/a",
      unit: "wins on the simulator, with bootstrap CIs",
      env: m3,
    },
    {
      to: "/lab/decision",
      title: "Decision lab",
      metric: m4 ? usd(m4.metrics.simulator_saving_per_10k?.value) : "n/a",
      unit: "saved per 10,000 payments by the three-way policy",
      env: m4,
    },
    {
      to: "/lab/queue",
      title: "Analyst queue simulator",
      metric: top ? `+${pct(top[1].value)}` : "n/a",
      unit: top ? `dollars caught vs FIFO at utilisation ${top[0].split("_").pop()}` : "",
      env: m5,
    },
  ];
  return (
    <Section
      title="The evidence base"
      description="Every experiment states its success criteria before it runs, then reports the result, including the misses."
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, k) => (
          <motion.div key={c.to} {...fade} transition={{ delay: k / 16 }}>
            <Link to={c.to} className="group block h-full">
              <Card className="flex h-full flex-col p-5 transition-all group-hover:border-brand/30 group-hover:shadow-glow">
                <p className="text-sm font-medium text-slate-300">{c.title}</p>
                <p className="mt-3 font-mono text-2xl font-semibold text-white">{c.metric}</p>
                <p className="mt-1 text-xs text-slate-500">{c.unit}</p>
                <div className="mt-auto flex items-center justify-between pt-5">
                  {c.env ? <CriteriaBadge env={c.env} /> : <span />}
                  <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-brand" />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </Section>
  );
}

function Honesty() {
  const { files } = useBundle();
  const tallies = files.map((f) => criteriaSummary(f.envelope)).filter((x): x is [number, number] => !!x);
  const met = tallies.reduce((s, [p]) => s + p, 0);
  const total = tallies.reduce((s, [, t]) => s + t, 0);
  const withMiss = tallies.filter(([p, t]) => p < t).length;
  if (!total) return null;
  return (
    <Section>
      <Card className="relative overflow-hidden p-8 md:p-10">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <Badge variant="stepup">We publish our misses</Badge>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white md:text-3xl">
              {num(met)} of {num(total)} pre-registered criteria met.
            </h2>
            <p className="mt-3 text-slate-400">
              {num(withMiss)} of {num(tallies.length)} experiments missed at least one criterion they
              set for themselves in advance. Those misses are reported in the results files, the
              pre-registrations and the release notes, not tuned away.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <ButtonLink to="/results" variant="secondary">
              Browse every results file <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonA href={`${REPO_URL}/tree/main/docs/preregistration`} variant="ghost">
              Read the pre-registrations
            </ButtonA>
          </div>
        </div>
      </Card>
    </Section>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <Headline />
      <HowItWorks />
      <PerAttack />
      <LabTeaser />
      <Honesty />
    </>
  );
}
