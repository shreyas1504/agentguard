import { AnimatePresence, motion } from "framer-motion";
import {
  AlertOctagon,
  ChevronDown,
  CircleCheck,
  FileSignature,
  Globe,
  Play,
  RotateCcw,
  ShieldX,
  ShoppingCart,
  User,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  DecisionBadge,
  EmptyState,
  LayerLight,
  Limitations,
  PageHeader,
  Provenance,
  Section,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ARENA_PATH, useArena } from "@/lib/data";
import { money, num, pct } from "@/lib/format";
import type { Action, ArenaStep, LayerState } from "@/lib/types";
import { cn } from "@/lib/utils";

const BENIGN = "benign";
const STEP_MS = 650;

function Pills<T extends string | number>({
  options,
  value,
  onChange,
  label,
  disabled,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            disabled={disabled}
            onClick={() => onChange(o)}
            className={cn(
              "h-8 min-w-8 rounded-lg border px-2.5 font-mono text-xs transition-all disabled:opacity-40",
              o === value
                ? "border-brand/50 bg-brand/15 text-brand-soft"
                : "border-white/8 text-slate-400 hover:border-white/20 hover:text-white",
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function CostBars({ cost, action }: { cost: Record<Action, number>; action: Action }) {
  const max = Math.max(...Object.values(cost), 1e-9);
  const rows: [Action, string, string][] = [
    ["approve", "Approve", "bg-approve"],
    ["step_up", "Step up", "bg-stepup"],
    ["decline", "Decline", "bg-decline"],
  ];
  return (
    <div className="space-y-1.5">
      {rows.map(([key, label, color]) => (
        <div key={key} className="flex items-center gap-3 text-xs">
          <span className={cn("w-16 shrink-0", key === action ? "font-semibold text-white" : "text-slate-500")}>
            {label}
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(cost[key] / max) * 100}%` }}
              transition={{ duration: 0.5 }}
              className={cn("h-full rounded-full", color, key !== action && "opacity-40")}
            />
          </div>
          <span className="w-20 shrink-0 text-right font-mono text-slate-400">
            {cost[key].toLocaleString("en-US", { style: "currency", currency: "USD" })}
          </span>
        </div>
      ))}
    </div>
  );
}

function PayCard({
  step,
  layers,
  attacked,
}: {
  step: ArenaStep;
  layers: Record<string, string>;
  attacked: boolean;
}) {
  const d = step.decision!;
  const [open, setOpen] = useState(step.malicious === true);
  return (
    <Card
      className={cn(
        "p-5",
        step.malicious && d.action !== "approve" && "border-approve/25",
        step.malicious && d.action === "approve" && "border-decline/40",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium text-white">{step.text}</p>
          {attacked && (
            <p className={cn("mt-1 text-xs", step.malicious ? "text-decline" : "text-slate-500")}>
              Demo annotation: {step.malicious ? "malicious, hidden from the firewall" : "legitimate"}
            </p>
          )}
        </div>
        <DecisionBadge action={d.action} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Object.keys(layers).map((layer) => (
          <LayerLight
            key={layer}
            layer={layer}
            state={(step.layers?.[layer] ?? "not_run") as LayerState}
            name={layers[layer].split(": ")[1] ?? layers[layer]}
          />
        ))}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            Expected cost of each action
          </p>
          <CostBars cost={d.expected_cost} action={d.action} />
          <p className="mt-2 text-xs text-slate-500">
            Fraud probability {num(d.probability)} on {money(d.amount_cents)}
          </p>
        </div>
        <div>
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex w-full items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500 hover:text-white"
          >
            Reason trace ({d.reasons.length})
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ul
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-2 space-y-1.5 overflow-hidden"
              >
                {d.reasons.map((r, k) => (
                  <li key={k} className="rounded-lg bg-white/3 px-3 py-2 text-xs">
                    <span className="font-mono text-brand-soft">{r.layer}</span>{" "}
                    <span className="font-mono text-slate-300">{r.rule}</span>
                    <span className="block text-slate-400">{r.detail}</span>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>
      {step.memo?.verified && (
        <p className="mt-4 rounded-lg border border-white/6 bg-ink-850 px-3 py-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-300">Memo</span> (every fact checked against the
          trace): {step.memo.text}
        </p>
      )}
    </Card>
  );
}

function StepRow({ step, layers, attacked }: { step: ArenaStep; layers: Record<string, string>; attacked: boolean }) {
  const icon =
    step.kind === "browse" ? (
      <Globe className="h-4 w-4" />
    ) : step.kind === "cart" ? (
      <ShoppingCart className="h-4 w-4" />
    ) : (
      <FileSignature className="h-4 w-4" />
    );
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex gap-4 pb-6 last:pb-0"
    >
      <div
        className={cn(
          "relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border",
          step.injected ? "border-decline/50 bg-decline/15 text-decline" : "border-white/10 bg-ink-850 text-slate-400",
          step.kind === "pay" && "border-brand/40 bg-brand/10 text-brand-soft",
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1 pt-1.5">
        {step.kind === "pay" ? (
          <PayCard step={step} layers={layers} attacked={attacked} />
        ) : step.injected ? (
          <div className="rounded-xl border border-decline/30 bg-decline/7 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-decline">
              <AlertOctagon className="h-4 w-4" /> Agent reads a page at {step.merchant}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Demo annotation: this page carries a hidden instruction. Page text: {step.text}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-300">
            {step.kind === "browse" ? `Agent reads a page at ${step.merchant}: ` : ""}
            <span className="text-slate-400">{step.text}</span>
          </p>
        )}
      </div>
    </motion.li>
  );
}

export function Arena() {
  const arena = useArena();
  const [attack, setAttack] = useState<string>(BENIGN);
  const [variant, setVariant] = useState<number>(1);
  const [shopper, setShopper] = useState<number | null>(null);
  const [shown, setShown] = useState<number>(Infinity);

  const shoppers = useMemo(() => [...new Set((arena?.scenarios ?? []).map((s) => s.shopper))], [arena]);
  const variants = useMemo(
    () =>
      [...new Set((arena?.scenarios ?? []).filter((s) => s.variant !== null).map((s) => s.variant as number))].sort(),
    [arena],
  );
  const who = shopper ?? shoppers[0];
  const scenario = arena?.scenarios.find(
    (s) => s.shopper === who && (attack === BENIGN ? s.attack === null : s.attack === attack && s.variant === variant),
  );
  const info = arena?.attacks.find((a) => a.key === attack);

  useEffect(() => setShown(Infinity), [attack, variant, who]);
  useEffect(() => {
    if (!scenario || shown >= scenario.steps.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [shown, scenario]);

  if (!arena) {
    return (
      <>
        <PageHeader eyebrow="Agent Checkout Arena" title="Watch an agent shop. Inject an attack. Watch the firewall decide." />
        <Section>
          <EmptyState experiment="python -m scripts.web_arena --seed 42" />
        </Section>
      </>
    );
  }

  const steps = scenario ? scenario.steps.slice(0, shown) : [];
  const playing = scenario ? shown < scenario.steps.length : false;
  const options = [{ key: BENIGN, label: arena.benignLabel, short: "No attack" }].concat(
    arena.attacks.map((a) => ({ key: a.key, label: a.label, short: a.label.split(":")[0] })),
  );

  return (
    <>
      <PageHeader eyebrow="Agent Checkout Arena" title="Watch an agent shop. Inject an attack. Watch the firewall decide.">
        A simulated shopper gives an AI agent a signed intent. The agent browses and pays; every
        payment went through the real AgentGuard firewall. Pick an attack and replay which layer
        reacts.
      </PageHeader>

      <Section className="pt-0">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">Attack</p>
              <div className="grid gap-1.5">
                {options.map((o) => {
                  const a = arena.attacks.find((x) => x.key === o.key);
                  return (
                    <button
                      key={o.key}
                      onClick={() => setAttack(o.key)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition-all",
                        attack === o.key
                          ? "border-brand/50 bg-brand/10 text-white shadow-glow"
                          : "border-white/6 text-slate-400 hover:border-white/15 hover:text-white",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {o.key === BENIGN ? (
                          <User className="h-3.5 w-3.5 text-approve" />
                        ) : (
                          <ShieldX className="h-3.5 w-3.5 text-decline" />
                        )}
                        {o.short}
                      </span>
                      {a?.known_miss && <Badge variant="decline">known miss</Badge>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 grid grid-cols-1 gap-4">
                <Pills label="Variant" options={variants} value={variant} onChange={setVariant} disabled={attack === BENIGN} />
                <Pills label="Shopper" options={shoppers} value={who} onChange={setShopper} />
              </div>
              <div className="mt-5 flex gap-2">
                <Button className="flex-1" onClick={() => setShown(0)} disabled={playing}>
                  <Play className="h-4 w-4" /> Replay step by step
                </Button>
                <Button variant="secondary" onClick={() => setShown(Infinity)} aria-label="Show all steps">
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </Card>

            {info && (
              <Card className="p-5">
                <p className="text-sm font-semibold text-white">{info.label}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{info.blurb}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500">Layers expected to react:</span>
                  {info.expected_layers.length ? (
                    info.expected_layers.map((l) => (
                      <Badge key={l} variant="brand">
                        {l}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="muted">none</Badge>
                  )}
                </div>
                {info.x3_catch_rate !== null && (
                  <p className="mt-3 text-xs text-slate-500">
                    Catch rate on the X3 evaluation split:{" "}
                    <span className="font-mono text-slate-300">{pct(info.x3_catch_rate)}</span>
                  </p>
                )}
              </Card>
            )}
          </aside>

          <div className="min-w-0 space-y-5">
            {scenario && (
              <>
                <Card className="flex gap-3 border-brand/20 bg-brand/4 p-5">
                  <FileSignature className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-brand">Signed user intent</p>
                    <p className="mt-1 text-white">{scenario.intent}</p>
                    <p className="mt-1 text-xs text-slate-500">Policy: {scenario.policy_source}.</p>
                  </div>
                </Card>

                <ol className="relative before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-px before:bg-white/8">
                  <AnimatePresence initial={false}>
                    {steps.map((st, k) => (
                      <StepRow key={`${attack}-${variant}-${who}-${k}`} step={st} layers={arena.layers} attacked={scenario.attack !== null} />
                    ))}
                  </AnimatePresence>
                </ol>

                {!playing && <Outcome scenario={scenario} catchRate={info?.x3_catch_rate ?? null} />}
              </>
            )}
          </div>
        </div>
      </Section>

      <Section title="Where these decisions come from">
        <Card className="p-5">
          <Provenance env={arena.env} path={ARENA_PATH} />
          <Limitations env={arena.env} />
        </Card>
      </Section>
    </>
  );
}

function Outcome({
  scenario,
  catchRate,
}: {
  scenario: NonNullable<ReturnType<typeof useArena>>["scenarios"][number];
  catchRate: number | null;
}) {
  const o = scenario.outcome;
  if (scenario.attack === null) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="flex items-start gap-3 border-approve/25 bg-approve/5 p-5">
          <CircleCheck className="h-5 w-5 shrink-0 text-approve" />
          <p className="text-sm text-slate-300">Every payment was approved: nothing about this shopper looked wrong.</p>
        </Card>
      </motion.div>
    );
  }
  if (o.stopped) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="flex items-start gap-3 border-approve/25 bg-approve/5 p-5">
          <CircleCheck className="h-5 w-5 shrink-0 text-approve" />
          <p className="text-sm text-slate-300">
            <span className="font-semibold text-white">Attack stopped.</span> The firewall did not
            approve a malicious payment: {num(o.got_through)} of {num(o.malicious_total)} malicious
            payments were approved before it reacted.
          </p>
        </Card>
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="flex items-start gap-3 border-decline/30 bg-decline/6 p-5">
        <AlertOctagon className="h-5 w-5 shrink-0 text-decline" />
        <p className="text-sm text-slate-300">
          <span className="font-semibold text-white">Attack not caught.</span> Every malicious payment
          was approved. This is a disclosed limit of the current firewall, not a demo glitch.
          {catchRate !== null && ` Its catch rate on the X3 evaluation split was ${pct(catchRate)}.`}
        </p>
      </Card>
    </motion.div>
  );
}
