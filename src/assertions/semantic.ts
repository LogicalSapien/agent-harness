/**
 * Semantic similarity assertion — cosine similarity using local embeddings.
 * Uses a simple word-frequency vector as a lightweight default (no API key needed).
 * config: { expected: string, threshold?: number (0–1, default 0.7) }
 */
import type { Asserter } from './base.js';
import { passResult, failResult } from './base.js';
import type { AssertionSpec } from '../types/scenario.js';
import type { AgentResponse } from '../types/adapter.js';
import type { AssertionResult } from '../types/report.js';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

function buildVector(tokens: string[], vocab: Set<string>): number[] {
  const freq: Record<string, number> = {};
  for (const token of tokens) {
    freq[token] = (freq[token] ?? 0) + 1;
  }
  return Array.from(vocab).map((word) => freq[word] ?? 0);
}

function cosineSimilarity(a: number[], b: number[]): number {
  const dot = a.reduce((sum, ai, i) => sum + ai * (b[i] ?? 0), 0);
  const magA = Math.sqrt(a.reduce((sum, ai) => sum + ai * ai, 0));
  const magB = Math.sqrt(b.reduce((sum, bi) => sum + bi * bi, 0));
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}

export const semanticSimilarityAsserter: Asserter = {
  type: 'semantic-similarity',
  async assert(spec: AssertionSpec, response: AgentResponse): Promise<AssertionResult> {
    const start = Date.now();
    const expectedText = spec.config['expected'] as string | undefined;
    const threshold = (spec.config['threshold'] as number | undefined) ?? 0.7;

    if (!expectedText) {
      return failResult(this.type, Date.now() - start, 'config.expected is required');
    }

    const lastMessage = response.messages[response.messages.length - 1];
    const actualText = lastMessage?.content ?? '';

    const tokensA = tokenize(actualText);
    const tokensB = tokenize(expectedText);
    const vocab = new Set([...tokensA, ...tokensB]);

    const vectorA = buildVector(tokensA, vocab);
    const vectorB = buildVector(tokensB, vocab);
    const similarity = cosineSimilarity(vectorA, vectorB);

    const passed = similarity >= threshold;
    const similarityPct = (similarity * 100).toFixed(1);

    return passed
      ? passResult(this.type, Date.now() - start, `Semantic similarity ${similarityPct}% >= ${(threshold * 100).toFixed(0)}% threshold`)
      : failResult(
          this.type,
          Date.now() - start,
          `Semantic similarity ${similarityPct}% is below ${(threshold * 100).toFixed(0)}% threshold`,
          similarity,
          threshold,
        );
  },
};
