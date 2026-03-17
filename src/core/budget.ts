/**
 * Budget enforcement — checks cost, latency, and token limits.
 */
import type { BudgetSpec } from '../types/scenario.js';
import type { BudgetViolation } from '../types/report.js';

export interface BudgetCheckInput {
  costUsd: number;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

export function checkBudget(
  input: BudgetCheckInput,
  budget: BudgetSpec,
): BudgetViolation[] {
  const violations: BudgetViolation[] = [];

  if (budget.maxCostUsd !== undefined && input.costUsd > budget.maxCostUsd) {
    violations.push({ metric: 'cost', actual: input.costUsd, limit: budget.maxCostUsd });
  }
  if (budget.maxLatencyMs !== undefined && input.latencyMs > budget.maxLatencyMs) {
    violations.push({ metric: 'latency', actual: input.latencyMs, limit: budget.maxLatencyMs });
  }
  if (budget.maxInputTokens !== undefined && input.inputTokens > budget.maxInputTokens) {
    violations.push({ metric: 'inputTokens', actual: input.inputTokens, limit: budget.maxInputTokens });
  }
  if (budget.maxOutputTokens !== undefined && input.outputTokens > budget.maxOutputTokens) {
    violations.push({ metric: 'outputTokens', actual: input.outputTokens, limit: budget.maxOutputTokens });
  }

  return violations;
}

export function mergeBudgets(base: BudgetSpec | undefined, override: BudgetSpec | undefined): BudgetSpec | undefined {
  if (!base && !override) return undefined;
  return { ...base, ...override };
}
