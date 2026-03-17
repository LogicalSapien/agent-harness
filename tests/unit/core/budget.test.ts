import { checkBudget, mergeBudgets } from '../../../src/core/budget.js';

describe('checkBudget', () => {
  const input = {
    costUsd: 0.05,
    latencyMs: 2000,
    inputTokens: 500,
    outputTokens: 300,
  };

  it('returns no violations when within budget', () => {
    const violations = checkBudget(input, {
      maxCostUsd: 1.0,
      maxLatencyMs: 10000,
      maxInputTokens: 1000,
      maxOutputTokens: 1000,
    });
    expect(violations).toHaveLength(0);
  });

  it('reports cost violation', () => {
    const violations = checkBudget(input, { maxCostUsd: 0.01 });
    expect(violations).toHaveLength(1);
    expect(violations[0]?.metric).toBe('cost');
  });

  it('reports latency violation', () => {
    const violations = checkBudget(input, { maxLatencyMs: 500 });
    expect(violations[0]?.metric).toBe('latency');
  });

  it('reports token violations', () => {
    const violations = checkBudget(input, { maxInputTokens: 100, maxOutputTokens: 100 });
    expect(violations).toHaveLength(2);
  });
});

describe('mergeBudgets', () => {
  it('returns undefined when both are undefined', () => {
    expect(mergeBudgets(undefined, undefined)).toBeUndefined();
  });

  it('override wins over base', () => {
    const merged = mergeBudgets({ maxCostUsd: 1.0 }, { maxCostUsd: 0.5 });
    expect(merged?.maxCostUsd).toBe(0.5);
  });

  it('base fills in when override is missing field', () => {
    const merged = mergeBudgets({ maxCostUsd: 1.0, maxLatencyMs: 5000 }, { maxCostUsd: 0.5 });
    expect(merged?.maxLatencyMs).toBe(5000);
  });
});
