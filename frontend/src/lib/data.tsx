import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import type { ArenaAttack, ArenaScenario, Bundle, Costs, Envelope, ResultFile } from "./types";

type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; bundle: Bundle };

const ResultsContext = createContext<State>({ status: "loading" });

export const EMPTY_BUNDLE: Bundle = { files: [], problems: [], figures: [] };

/** Loads /data/results.json, the bundle scripts/bundle-results.mjs writes at build time. */
export function ResultsProvider({ children, bundle }: { children: ReactNode; bundle?: Bundle }) {
  const [state, setState] = useState<State>(
    bundle ? { status: "ready", bundle } : { status: "loading" },
  );
  useEffect(() => {
    if (bundle) return;
    let alive = true;
    fetch("/data/results.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Bundle>;
      })
      .then((b) => alive && setState({ status: "ready", bundle: b }))
      .catch((e: Error) => alive && setState({ status: "error", error: e.message }));
    return () => {
      alive = false;
    };
  }, [bundle]);
  return <ResultsContext.Provider value={state}>{children}</ResultsContext.Provider>;
}

export function useResultsState(): State {
  return useContext(ResultsContext);
}

export function useBundle(): Bundle {
  const state = useContext(ResultsContext);
  return state.status === "ready" ? state.bundle : EMPTY_BUNDLE;
}

export function useFile(path: string): ResultFile | undefined {
  const { files } = useBundle();
  return useMemo(() => files.find((f) => f.path === path), [files, path]);
}

export function useEnvelope(path: string): Envelope | undefined {
  return useFile(path)?.envelope;
}

export const ARENA_PATH = "results/web/arena_scenarios.json";

export type ArenaData = {
  env: Envelope;
  scenarios: ArenaScenario[];
  attacks: ArenaAttack[];
  layers: Record<string, string>;
  benignLabel: string;
  baseCosts: Costs;
};

export function useArena(): ArenaData | undefined {
  const env = useEnvelope(ARENA_PATH);
  return useMemo(() => {
    if (!env) return undefined;
    const m = env.metrics;
    return {
      env,
      scenarios: (m.scenarios?.value as ArenaScenario[]) ?? [],
      attacks: (m.attacks?.value as ArenaAttack[]) ?? [],
      layers: (m.layers?.value as Record<string, string>) ?? {},
      benignLabel: (m.benign_label?.value as string) ?? "No attack",
      baseCosts: m.base_costs?.value as Costs,
    };
  }, [env]);
}
