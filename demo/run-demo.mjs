#!/usr/bin/env node
/**
 * Demo runner — shows agent-harness in action using scripted mock responses.
 * Showcases: passing scenarios, failing scenarios, budget violations, statistical scoring.
 */
import { runScenarios, registerAdapter, MockAdapter } from '../dist/index.js';

// ─── Scenario 1: PASS — Weather agent calls right tool with right args ─────────
const weatherScenario = {
  id: 'weather-agent',
  name: 'Weather Agent — Tool Call & Response Check',
  description: 'Verifies agent calls get_weather with city arg and returns useful info',
  tags: ['weather', 'smoke'],
  adapter: 'demo-weather',
  adapterConfig: { model: 'claude-3-haiku-20240307' },
  steps: [{
    id: 'ask-london',
    description: 'User asks for London weather',
    input: [{ role: 'user', content: 'What is the weather in London today?' }],
    assertions: [
      { type: 'tool-call-includes', config: { tool: 'get_weather' } },
      { type: 'tool-call-arguments', config: { tool: 'get_weather', arguments: { city: 'London' }, matchMode: 'subset' } },
      { type: 'regex', config: { pattern: '(temperature|degrees|°|weather)', flags: 'i' } },
      { type: 'semantic-similarity', config: { expected: 'The weather in London is cloudy with mild temperatures', threshold: 0.5 } },
    ],
  }],
  budget: { maxCostUsd: 0.01, maxLatencyMs: 5000 },
  scoring: { runs: 1, passThreshold: 1.0 },
};
registerAdapter('demo-weather', new MockAdapter([{
  content: 'The weather in London today is 14°C with overcast skies and light drizzle.',
  toolCalls: [{ id: 'tc1', name: 'get_weather', arguments: { city: 'London', units: 'celsius' } }],
  inputTokens: 312, outputTokens: 48, latencyMs: 820,
}]));

// ─── Scenario 2: PASS — Search agent correct sequence ──────────────────────────
const searchScenario = {
  id: 'search-agent',
  name: 'Research Agent — Tool Call Sequence',
  description: 'Verifies agent calls search_web BEFORE summarise (ordered pipeline)',
  tags: ['search', 'sequence'],
  adapter: 'demo-search',
  adapterConfig: { model: 'gpt-4o-mini' },
  steps: [{
    id: 'research-topic',
    description: 'User asks agent to research TypeScript 5.6',
    input: [{ role: 'user', content: 'Research the new features in TypeScript 5.6 and summarise them' }],
    assertions: [
      { type: 'tool-call-sequence', config: { sequence: ['search_web', 'summarise'] } },
      { type: 'tool-call-includes', config: { tool: 'search_web', minTimes: 1 } },
      { type: 'regex', config: { pattern: 'TypeScript', flags: 'i' } },
    ],
  }],
  budget: { maxCostUsd: 0.005, maxLatencyMs: 8000 },
  scoring: { runs: 1, passThreshold: 1.0 },
};
registerAdapter('demo-search', new MockAdapter([{
  content: 'TypeScript 5.6 introduces several improvements including enhanced type narrowing and decorator metadata support.',
  toolCalls: [
    { id: 'tc1', name: 'search_web', arguments: { query: 'TypeScript 5.6 new features' } },
    { id: 'tc2', name: 'summarise', arguments: { content: 'search results...' } },
  ],
  inputTokens: 245, outputTokens: 72, latencyMs: 1340,
}]));

// ─── Scenario 3: FAIL — Wrong tool order (summarise before search) ─────────────
const wrongOrderScenario = {
  id: 'wrong-order-agent',
  name: 'Broken Agent — Wrong Tool Order (Expected Failure)',
  description: 'Demonstrates catching a broken pipeline where agent skips search',
  tags: ['search', 'negative'],
  adapter: 'demo-wrong-order',
  adapterConfig: { model: 'gpt-4o-mini' },
  steps: [{
    id: 'research-broken',
    input: [{ role: 'user', content: 'Summarise the latest AI news' }],
    assertions: [
      { type: 'tool-call-sequence', config: { sequence: ['search_web', 'summarise'] } },
    ],
  }],
  scoring: { runs: 1, passThreshold: 1.0 },
};
registerAdapter('demo-wrong-order', new MockAdapter([{
  content: 'Here is a summary of AI news.',
  toolCalls: [
    { id: 'tc1', name: 'summarise', arguments: { content: 'some content' } },
  ],  // ← missing search_web first!
  inputTokens: 180, outputTokens: 30, latencyMs: 560,
}]));

// ─── Scenario 4: FAIL — Budget exceeded ────────────────────────────────────────
const budgetScenario = {
  id: 'budget-exceeded-agent',
  name: 'Expensive Agent — Budget Violation (Expected Failure)',
  description: 'Demonstrates budget enforcement: agent uses too many tokens',
  tags: ['budget', 'negative'],
  adapter: 'demo-budget',
  adapterConfig: { model: 'claude-3-opus-20240229' },
  steps: [{
    id: 'expensive-task',
    input: [{ role: 'user', content: 'Write a detailed essay about the history of computing' }],
    assertions: [
      { type: 'regex', config: { pattern: 'computing', flags: 'i' } },
    ],
  }],
  budget: { maxCostUsd: 0.001, maxOutputTokens: 100 },   // ← very tight budget
  scoring: { runs: 1, passThreshold: 1.0 },
};
registerAdapter('demo-budget', new MockAdapter([{
  content: 'The history of computing spans decades of innovation...',
  toolCalls: [],
  inputTokens: 8200, outputTokens: 4500, latencyMs: 3200,
}]));

// ─── Scenario 5: PASS — Statistical scoring (3 runs, 100% pass rate) ──────────
const statScenario = {
  id: 'math-agent-statistical',
  name: 'Math Agent — Statistical Consistency (3 runs)',
  description: 'Runs 3 times to verify agent is consistent. Needs 100% pass rate.',
  tags: ['math', 'statistical'],
  adapter: 'demo-math',
  adapterConfig: { model: 'gpt-4o-mini' },
  steps: [{
    id: 'arithmetic',
    input: [{ role: 'user', content: 'What is 17 × 23?' }],
    assertions: [
      { type: 'regex', config: { pattern: '391' } },
    ],
  }],
  budget: { maxCostUsd: 0.005, maxLatencyMs: 5000 },
  scoring: { runs: 3, passThreshold: 1.0 },
};
registerAdapter('demo-math', new MockAdapter([
  { content: 'The answer is 391.', toolCalls: [], inputTokens: 45, outputTokens: 12, latencyMs: 310 },
  { content: '17 × 23 = 391', toolCalls: [], inputTokens: 45, outputTokens: 10, latencyMs: 280 },
  { content: '391 is the result of 17 multiplied by 23.', toolCalls: [], inputTokens: 45, outputTokens: 15, latencyMs: 295 },
]));

// ─── Run all scenarios ─────────────────────────────────────────────────────────
const report = await runScenarios(
  [weatherScenario, searchScenario, wrongOrderScenario, budgetScenario, statScenario],
  { concurrency: 1 }
);

// Print pretty report
const chalk = (await import('chalk')).default;
const PASS = chalk.green('✓');
const FAIL = chalk.red('✗');
const WARN = chalk.yellow('⚠');

console.log(chalk.bold.white('\n┌─────────────────────────────────────────────────────────┐'));
console.log(chalk.bold.white('│           agent-harness  ·  Live Demo                    │'));
console.log(chalk.bold.white('└─────────────────────────────────────────────────────────┘'));

for (const s of report.scenarios) {
  const icon = s.passed ? PASS : FAIL;
  const runs = s.runs.length > 1 ? chalk.grey(` (${s.runs.length} runs · ${(s.passRate*100).toFixed(0)}% pass rate)`) : '';
  console.log(`\n  ${icon}  ${chalk.bold(s.scenarioName)}${runs}`);
  console.log(chalk.grey(`       p50: ${s.p50LatencyMs}ms   p95: ${s.p95LatencyMs}ms   avg cost: $${s.meanCostUsd.toFixed(5)}`));

  for (const run of s.runs) {
    if (s.runs.length > 1) {
      const ri = run.status === 'pass' ? PASS : FAIL;
      console.log(`       Run #${run.runIndex+1}: ${ri}`);
    }
    if (run.budgetViolations.length > 0) {
      for (const v of run.budgetViolations) {
        console.log(chalk.red(`       ${WARN} Budget exceeded — ${v.metric}: ${typeof v.actual === 'number' && v.metric === 'cost' ? '$'+v.actual.toFixed(5) : v.actual} > limit ${typeof v.limit === 'number' && v.metric === 'cost' ? '$'+v.limit.toFixed(5) : v.limit}`));
      }
    }
    for (const step of run.steps) {
      for (const a of step.assertions) {
        const ai = a.status === 'pass' ? PASS : (a.status === 'error' ? WARN : FAIL);
        if (a.status !== 'pass' || s.runs.length === 1) {
          console.log(`       ${ai} [${chalk.cyan(a.type)}] ${a.message ?? ''}`);
          if (a.status === 'fail' && a.actual !== undefined) {
            console.log(chalk.grey(`           actual:   ${JSON.stringify(a.actual)}`));
            console.log(chalk.grey(`           expected: ${JSON.stringify(a.expected)}`));
          }
        }
      }
    }
  }
}

const divider = chalk.grey('─'.repeat(60));
console.log(`\n${divider}`);
const total = report.summary.total;
const passed = report.summary.passed;
const failed = report.summary.failed;
const line = report.passed
  ? chalk.green.bold(`  ✓  All ${total} scenarios passed`)
  : chalk.red.bold(`  ✗  ${failed} of ${total} scenarios failed`);
console.log(line);
console.log(chalk.grey(`     Passed: ${passed}  Failed: ${failed}  Duration: ${report.totalDurationMs}ms\n`));

process.exit(report.passed ? 0 : 1);
