/**
 * Statistical scorer — aggregates multi-run results into a ScenarioReport.
 */
import type { RunResult, ScenarioReport } from '../types/report.js';
import type { Scenario } from '../types/scenario.js';

function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  const index = Math.ceil((p / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, index)] ?? 0;
}

export function scoreScenario(
  scenario: Scenario,
  runs: RunResult[],
  startedAt: string,
  completedAt: string,
): ScenarioReport {
  const passThreshold = scenario.scoring?.passThreshold ?? 1.0;
  const passedRuns = runs.filter((r) => r.status === 'pass').length;
  const passRate = runs.length > 0 ? passedRuns / runs.length : 0;

  const latencies = runs.map((r) => r.totalLatencyMs).sort((a, b) => a - b);
  const costs = runs.map((r) => r.totalCostUsd);
  const meanCostUsd = costs.length > 0
    ? costs.reduce((a, b) => a + b, 0) / costs.length
    : 0;

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    runs,
    passRate,
    passed: passRate >= passThreshold,
    p50LatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    meanCostUsd,
    startedAt,
    completedAt,
  };
}
