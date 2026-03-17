/**
 * Assertion registry — maps type strings to Asserter implementations.
 */
import type { Asserter } from './base.js';
import { toolCallSequenceAsserter, toolCallIncludesAsserter, toolCallArgumentsAsserter } from './tool-call.js';
import { jsonSchemaAsserter } from './json-schema.js';
import { regexAsserter } from './regex.js';
import { semanticSimilarityAsserter } from './semantic.js';
import { customAsserter } from './custom.js';
import { HarnessError } from '../utils/errors.js';

const registry = new Map<string, Asserter>([
  ['tool-call-sequence', toolCallSequenceAsserter],
  ['tool-call-includes', toolCallIncludesAsserter],
  ['tool-call-arguments', toolCallArgumentsAsserter],
  ['json-schema', jsonSchemaAsserter],
  ['regex', regexAsserter],
  ['semantic-similarity', semanticSimilarityAsserter],
  ['custom', customAsserter],
]);

export function registerAsserter(asserter: Asserter): void {
  registry.set(asserter.type, asserter);
}

export function resolveAsserter(type: string): Asserter {
  const asserter = registry.get(type);
  if (!asserter) {
    throw new HarnessError(
      `Assertion type "${type}" not found. Available: ${[...registry.keys()].join(', ')}`,
      'ASSERTION_ERROR',
    );
  }
  return asserter;
}

export { type Asserter } from './base.js';
export * from './tool-call.js';
export * from './json-schema.js';
export * from './regex.js';
export * from './semantic.js';
export * from './custom.js';
