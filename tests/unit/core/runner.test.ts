import { runScenario } from '../../../src/core/runner.js';
import { registerAdapter } from '../../../src/adapters/index.js';
import { MockAdapter } from '../../../src/adapters/mock.js';
import type { Scenario } from '../../../src/types/scenario.js';

const mockAdapter = new MockAdapter([
  {
    content: 'The weather in London is 15°C and cloudy.',
    toolCalls: [{ id: 'tc1', name: 'get_weather', arguments: { city: 'London' } }],
    inputTokens: 100,
    outputTokens: 50,
    latencyMs: 200,
  },
]);

// Register for tests
registerAdapter('test-mock', mockAdapter);

const baseScenario: Scenario = {
  id: 'test-scenario',
  name: 'Test Scenario',
  adapter: 'test-mock',
  adapterConfig: { model: 'mock' },
  steps: [
    {
      id: 'step-1',
      input: [{ role: 'user', content: 'What is the weather in London?' }],
      assertions: [
        { type: 'tool-call-includes', config: { tool: 'get_weather' } },
        { type: 'regex', config: { pattern: 'London', flags: 'i' } },
      ],
    },
  ],
};

describe('runScenario', () => {
  beforeEach(() => {
    mockAdapter.reset();
  });

  it('returns a passed ScenarioReport when assertions pass', async () => {
    const report = await runScenario(baseScenario);
    expect(report.passed).toBe(true);
    expect(report.passRate).toBe(1.0);
    expect(report.runs).toHaveLength(1);
    expect(report.runs[0]?.status).toBe('pass');
  });

  it('populates timing and cost data', async () => {
    const report = await runScenario(baseScenario);
    expect(report.p50LatencyMs).toBeGreaterThan(0);
    expect(report.meanCostUsd).toBeGreaterThanOrEqual(0);
  });

  it('runs multiple times with scoring.runs', async () => {
    const scenario: Scenario = {
      ...baseScenario,
      scoring: { runs: 3, passThreshold: 1.0 },
      adapter: 'mock', // use default mock
    };
    const report = await runScenario(scenario);
    expect(report.runs).toHaveLength(3);
  });

  it('fails scenario when assertion fails', async () => {
    const scenario: Scenario = {
      ...baseScenario,
      adapter: 'mock',
      steps: [
        {
          id: 'step-fail',
          input: [{ role: 'user', content: 'hello' }],
          assertions: [
            { type: 'tool-call-sequence', config: { sequence: ['nonexistent_tool'] } },
          ],
        },
      ],
    };
    const report = await runScenario(scenario);
    expect(report.passed).toBe(false);
  });
});
