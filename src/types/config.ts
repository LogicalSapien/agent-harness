/**
 * Harness configuration — agent-harness.config.ts / .js / .json
 */
import type { BudgetSpec, ScoringSpec } from './scenario.js';

export interface HarnessConfig {
  /** Glob patterns for scenario files (default: ["**\/*.scenario.yaml", "**\/*.scenario.json"]) */
  scenarios?: string[];
  /** Custom adapter registrations: id -> module path */
  adapters?: Record<string, string>;
  /** Output format */
  reporter?: 'pretty' | 'json' | 'tap';
  /** File path to write the RunReport JSON */
  outputFile?: string;
  /** Global budget defaults, overridable per scenario */
  defaultBudget?: BudgetSpec;
  /** Global scoring defaults */
  defaultScoring?: ScoringSpec;
  /** Max concurrent scenarios (default: 1) */
  concurrency?: number;
}
