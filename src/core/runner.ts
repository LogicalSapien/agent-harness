/**
 * Core scenario runner — orchestrates adapter invocation, assertion evaluation,
 * budget checking, and multi-run statistical repetition.
 */
import type { Scenario } from '../types/scenario.js';
import type { Message } from '../types/adapter.js';
import type { RunResult, StepResult, AssertionResult, ScenarioReport, RunReport } from '../types/report.js';
import { resolveAdapter } from '../adapters/index.js';
import { resolveAsserter } from '../assertions/index.js';
import { checkBudget, mergeBudgets } from './budget.js';
import { scoreScenario } from './scorer.js';
import { HarnessError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import pLimit from 'p-limit';

const HARNESS_VERSION = '1.0.0';

export interface RunnerOptions {
  concurrency?: number;
  defaultBudget?: Scenario['budget'];
  defaultScoring?: Scenario['scoring'];
  onScenarioStart?: (scenarioId: string) => void;
  onScenarioComplete?: (report: ScenarioReport) => void;
}

async function runSingleScenario(scenario: Scenario, runIndex: number): Promise<RunResult> {
  const adapter = resolveAdapter(scenario.adapter);
  let messageHistory: Message[] = [];
  const steps: StepResult[] = [];
  let totalCostUsd = 0;
  let totalLatencyMs = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (const step of scenario.steps) {
    logger.debug(`  Step: ${step.id}`, { runIndex });

    // Append the step's input messages to the running history
    messageHistory = [...messageHistory, ...step.input];

    let agentResponse;
    let invokeError: string | undefined;

    try {
      agentResponse = await adapter.invoke(messageHistory, scenario.adapterConfig);
      messageHistory = agentResponse.messages;

      totalInputTokens += agentResponse.inputTokens;
      totalOutputTokens += agentResponse.outputTokens;
      totalLatencyMs += agentResponse.latencyMs;
      totalCostUsd += adapter.estimateCost(agentResponse, scenario.adapterConfig.model);
    } catch (err) {
      invokeError = err instanceof Error ? err.message : String(err);
      const stepResult: StepResult = {
        stepId: step.id,
        status: 'error',
        assertions: [],
        error: invokeError,
      };
      steps.push(stepResult);
      // Can't continue without a response
      break;
    }

    // Run assertions
    const assertionResults: AssertionResult[] = [];
    for (const assertionSpec of step.assertions) {
      try {
        const asserter = resolveAsserter(assertionSpec.type);
        const result = await asserter.assert(assertionSpec, agentResponse);
        assertionResults.push(result);
      } catch (err) {
        assertionResults.push({
          type: assertionSpec.type,
          status: 'error',
          message: `Assertion runner error: ${err instanceof Error ? err.message : String(err)}`,
          durationMs: 0,
        });
      }
    }

    const stepPassed = assertionResults.every((r) => r.status === 'pass' || r.status === 'skip');
    steps.push({
      stepId: step.id,
      status: stepPassed ? 'pass' : 'fail',
      assertions: assertionResults,
      agentResponse,
    });
  }

  // Check budget
  const effectiveBudget = mergeBudgets(undefined, scenario.budget);
  const budgetViolations = effectiveBudget
    ? checkBudget({ costUsd: totalCostUsd, latencyMs: totalLatencyMs, inputTokens: totalInputTokens, outputTokens: totalOutputTokens }, effectiveBudget)
    : [];

  const allStepsPassed = steps.every((s) => s.status === 'pass');
  const runStatus = allStepsPassed && budgetViolations.length === 0 ? 'pass' : (steps.some((s) => s.status === 'error') ? 'error' : 'fail');

  return {
    runIndex,
    status: runStatus,
    steps,
    totalCostUsd,
    totalLatencyMs,
    totalInputTokens,
    totalOutputTokens,
    budgetViolations,
  };
}

export async function runScenario(
  scenario: Scenario,
  options: RunnerOptions = {},
): Promise<ScenarioReport> {
  const numRuns = scenario.scoring?.runs ?? options.defaultScoring?.runs ?? 1;
  const startedAt = new Date().toISOString();

  logger.debug(`Running scenario "${scenario.name}" (${numRuns} run(s))`);
  options.onScenarioStart?.(scenario.id);

  const runResults: RunResult[] = [];
  for (let i = 0; i < numRuns; i++) {
    const result = await runSingleScenario(scenario, i);
    runResults.push(result);
    logger.debug(`  Run ${i + 1}/${numRuns}: ${result.status}`);
  }

  const completedAt = new Date().toISOString();
  const report = scoreScenario(scenario, runResults, startedAt, completedAt);

  options.onScenarioComplete?.(report);
  return report;
}

export async function runScenarios(
  scenarios: Scenario[],
  options: RunnerOptions = {},
): Promise<RunReport> {
  const concurrency = options.concurrency ?? 1;
  const limit = pLimit(concurrency);
  const generatedAt = new Date().toISOString();
  const wallStart = Date.now();

  logger.info(`Running ${scenarios.length} scenario(s) with concurrency=${concurrency}`);

  const scenarioReports = await Promise.all(
    scenarios.map((s) => limit(() => runScenario(s, options))),
  );

  const totalDurationMs = Date.now() - wallStart;
  const passed = scenarioReports.filter((r) => r.passed).length;
  const failed = scenarioReports.filter((r) => !r.passed && r.runs.every((run) => run.status !== 'error')).length;
  const errored = scenarioReports.filter((r) => r.runs.some((run) => run.status === 'error')).length;

  return {
    version: '1',
    generatedAt,
    harnessVersion: HARNESS_VERSION,
    scenarios: scenarioReports,
    passed: scenarioReports.every((r) => r.passed),
    totalDurationMs,
    summary: {
      total: scenarioReports.length,
      passed,
      failed,
      errored,
    },
  };
}
