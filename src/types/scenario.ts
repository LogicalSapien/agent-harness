/**
 * Scenario types — what users write in YAML/JSON scenario files.
 */
import type { AdapterConfig, Message } from './adapter.js';

export interface AssertionSpec {
  type:
    | 'tool-call-sequence'
    | 'tool-call-includes'
    | 'tool-call-arguments'
    | 'json-schema'
    | 'regex'
    | 'semantic-similarity'
    | 'custom';
  config: Record<string, unknown>;
}

export interface ScenarioStep {
  id: string;
  description?: string;
  input: Message[];
  assertions: AssertionSpec[];
}

export interface BudgetSpec {
  maxCostUsd?: number;
  maxLatencyMs?: number;
  maxInputTokens?: number;
  maxOutputTokens?: number;
}

export interface ScoringSpec {
  /** Number of times to run the full scenario (default: 1) */
  runs?: number;
  /** Fraction of runs that must pass, 0–1 (default: 1.0) */
  passThreshold?: number;
}

export interface Scenario {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  adapter: string;
  adapterConfig: AdapterConfig;
  steps: ScenarioStep[];
  budget?: BudgetSpec;
  scoring?: ScoringSpec;
}
