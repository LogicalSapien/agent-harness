/**
 * Report types — the structured output of a harness run.
 */
import type { AgentResponse } from './adapter.js';

export type AssertionStatus = 'pass' | 'fail' | 'skip' | 'error';

export interface AssertionResult {
  type: string;
  status: AssertionStatus;
  message?: string;
  actual?: unknown;
  expected?: unknown;
  durationMs: number;
}

export interface BudgetViolation {
  metric: 'cost' | 'latency' | 'inputTokens' | 'outputTokens';
  actual: number;
  limit: number;
}

export interface StepResult {
  stepId: string;
  status: 'pass' | 'fail' | 'error';
  assertions: AssertionResult[];
  agentResponse?: AgentResponse;
  error?: string;
}

export interface RunResult {
  runIndex: number;
  status: 'pass' | 'fail' | 'error';
  steps: StepResult[];
  totalCostUsd: number;
  totalLatencyMs: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  budgetViolations: BudgetViolation[];
}

export interface ScenarioReport {
  scenarioId: string;
  scenarioName: string;
  runs: RunResult[];
  passRate: number;
  passed: boolean;
  p50LatencyMs: number;
  p95LatencyMs: number;
  meanCostUsd: number;
  startedAt: string;
  completedAt: string;
}

export interface RunReport {
  version: '1';
  generatedAt: string;
  harnessVersion: string;
  scenarios: ScenarioReport[];
  passed: boolean;
  totalDurationMs: number;
  summary: {
    total: number;
    passed: number;
    failed: number;
    errored: number;
  };
}
