/**
 * Deterministic mock adapter — for offline CI and harness self-tests.
 * Responses are scripted via a queue; if the queue is empty, returns a default response.
 */
import type { AgentAdapter, AdapterConfig, AgentResponse, Message, ToolCall } from '../types/adapter.js';

export interface MockResponse {
  content: string;
  toolCalls?: ToolCall[];
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
}

export class MockAdapter implements AgentAdapter {
  readonly providerId = 'mock';
  private readonly queue: MockResponse[];
  private callCount = 0;

  constructor(responses: MockResponse[] = []) {
    this.queue = [...responses];
  }

  async invoke(messages: Message[], _config: AdapterConfig): Promise<AgentResponse> {
    const script = this.queue[this.callCount] ?? this.queue[this.queue.length - 1];
    this.callCount++;

    const response: MockResponse = script ?? {
      content: 'Mock response',
      toolCalls: [],
      inputTokens: 100,
      outputTokens: 50,
      latencyMs: 50,
    };

    const assistantMessage: Message = {
      role: 'assistant',
      content: response.content,
      toolCalls: response.toolCalls,
    };

    return {
      messages: [...messages, assistantMessage],
      toolCallsEmitted: response.toolCalls ?? [],
      inputTokens: response.inputTokens ?? 100,
      outputTokens: response.outputTokens ?? 50,
      latencyMs: response.latencyMs ?? 50,
    };
  }

  estimateCost(response: AgentResponse, _model: string): number {
    // Mock adapter returns a trivial cost
    return (response.inputTokens + response.outputTokens) * 0.000001;
  }

  /** Reset the call counter (useful between test cases) */
  reset(): void {
    this.callCount = 0;
  }

  getCallCount(): number {
    return this.callCount;
  }
}
