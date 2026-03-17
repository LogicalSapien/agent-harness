/**
 * Public programmatic API for agent-harness.
 */
export { runScenario, runScenarios } from './core/runner.js';
export { loadScenarioFile, loadScenarioFiles } from './core/loader.js';
export { checkBudget, mergeBudgets } from './core/budget.js';
export { scoreScenario } from './core/scorer.js';
export { resolveAdapter, registerAdapter, AnthropicAdapter, OpenAIAdapter, MockAdapter } from './adapters/index.js';
export { resolveAsserter, registerAsserter } from './assertions/index.js';
export { HarnessError } from './utils/errors.js';
export { ExitCode } from './utils/exit-codes.js';
export { logger } from './utils/logger.js';
export type * from './types/index.js';
