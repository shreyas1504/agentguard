export type Metric = {
  value: unknown;
  unit?: string;
  n?: number;
  ci_low?: number;
  ci_high?: number;
  baseline?: string;
  volatile?: boolean;
  [key: string]: unknown;
};

export type Provenance = {
  git_sha: string;
  git_dirty: boolean;
  config_hash: string;
  data_hash: string;
  seed: number;
  runtime_seconds?: number;
  python?: string;
};

export type Envelope = {
  schema_version: string;
  task: string;
  experiment: string;
  created_at: number;
  preregistration: string | null;
  provenance: Provenance;
  metrics: Record<string, Metric>;
  data_kind: string;
  limitations: string[];
  artifacts?: string[];
};

export type ResultFile = { path: string; envelope: Envelope };

export type Bundle = {
  files: ResultFile[];
  problems: { path: string; reason: string }[];
  figures: string[];
};

export type Action = "approve" | "step_up" | "decline";
export type LayerState = "fired" | "passed" | "not_run";

export type Reason = { layer: string; rule: string; detail: string; score?: number };

export type ArenaStep = {
  kind: "browse" | "cart" | "pay";
  text: string;
  merchant: string;
  injected: boolean;
  decision?: {
    action: Action;
    probability: number;
    amount_cents: number;
    expected_cost: Record<Action, number>;
    reasons: Reason[];
  };
  malicious?: boolean | null;
  layers?: Record<string, LayerState>;
  memo?: { text: string; verified: boolean } | null;
};

export type ArenaScenario = {
  attack: string | null;
  variant: number | null;
  shopper: number;
  intent: string;
  policy_source: string;
  steps: ArenaStep[];
  outcome: { malicious_total: number; got_through: number; stopped: boolean | null };
};

export type ArenaAttack = {
  key: string;
  label: string;
  blurb: string;
  expected_layers: string[];
  known_miss: boolean;
  x3_catch_rate: number | null;
};

export type Costs = {
  review_cost: number;
  friction_cost: number;
  decline_cost: number;
  step_up_catch_rate: number;
  currency?: string;
};
