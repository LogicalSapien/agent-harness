import {
  toolCallSequenceAsserter,
  toolCallIncludesAsserter,
  toolCallArgumentsAsserter,
} from '../../../src/assertions/tool-call.js';
import type { AgentResponse } from '../../../src/types/adapter.js';

function mockResponse(toolNames: string[], args?: Record<string, unknown>[]): AgentResponse {
  return {
    messages: [{ role: 'assistant', content: 'Done' }],
    toolCallsEmitted: toolNames.map((name, i) => ({
      id: `call-${i}`,
      name,
      arguments: args?.[i] ?? {},
    })),
    inputTokens: 100,
    outputTokens: 50,
    latencyMs: 100,
  };
}

describe('tool-call-sequence', () => {
  it('passes when sequence matches exactly', async () => {
    const result = await toolCallSequenceAsserter.assert(
      { type: 'tool-call-sequence', config: { sequence: ['search', 'summarise'] } },
      mockResponse(['search', 'summarise']),
    );
    expect(result.status).toBe('pass');
  });

  it('fails when sequence is wrong order', async () => {
    const result = await toolCallSequenceAsserter.assert(
      { type: 'tool-call-sequence', config: { sequence: ['search', 'summarise'] } },
      mockResponse(['summarise', 'search']),
    );
    expect(result.status).toBe('fail');
  });

  it('fails when tools are missing', async () => {
    const result = await toolCallSequenceAsserter.assert(
      { type: 'tool-call-sequence', config: { sequence: ['search'] } },
      mockResponse([]),
    );
    expect(result.status).toBe('fail');
  });
});

describe('tool-call-includes', () => {
  it('passes when tool was called', async () => {
    const result = await toolCallIncludesAsserter.assert(
      { type: 'tool-call-includes', config: { tool: 'search' } },
      mockResponse(['search', 'summarise']),
    );
    expect(result.status).toBe('pass');
  });

  it('fails when tool was not called', async () => {
    const result = await toolCallIncludesAsserter.assert(
      { type: 'tool-call-includes', config: { tool: 'get_weather' } },
      mockResponse(['search']),
    );
    expect(result.status).toBe('fail');
  });

  it('fails when called fewer times than minTimes', async () => {
    const result = await toolCallIncludesAsserter.assert(
      { type: 'tool-call-includes', config: { tool: 'search', minTimes: 2 } },
      mockResponse(['search']),
    );
    expect(result.status).toBe('fail');
  });

  it('fails when called more times than maxTimes', async () => {
    const result = await toolCallIncludesAsserter.assert(
      { type: 'tool-call-includes', config: { tool: 'search', maxTimes: 1 } },
      mockResponse(['search', 'search']),
    );
    expect(result.status).toBe('fail');
  });
});

describe('tool-call-arguments', () => {
  it('passes on subset match', async () => {
    const result = await toolCallArgumentsAsserter.assert(
      { type: 'tool-call-arguments', config: { tool: 'search', arguments: { query: 'TypeScript' } } },
      mockResponse(['search'], [{ query: 'TypeScript', limit: 10 }]),
    );
    expect(result.status).toBe('pass');
  });

  it('fails when argument value differs', async () => {
    const result = await toolCallArgumentsAsserter.assert(
      { type: 'tool-call-arguments', config: { tool: 'search', arguments: { query: 'Python' } } },
      mockResponse(['search'], [{ query: 'TypeScript' }]),
    );
    expect(result.status).toBe('fail');
  });

  it('fails when tool was never called', async () => {
    const result = await toolCallArgumentsAsserter.assert(
      { type: 'tool-call-arguments', config: { tool: 'search', arguments: {} } },
      mockResponse([]),
    );
    expect(result.status).toBe('fail');
  });
});
