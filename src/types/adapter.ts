/**
 * Core adapter types — the plugin contract every AI provider adapter must implement.
 */

/** A single tool call the agent made during a turn */
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}

/** A single message in the conversation */
export interface Message {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

/** Raw response from a single agent invocation */
export interface AgentResponse {
  messages: Message[];
  toolCallsEmitted: ToolCall[];
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  rawResponse?: unknown;
}

/** Tool definition passed to the adapter */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

/** Configuration for an adapter instance */
export interface AdapterConfig {
  model: string;
  apiKey?: string;
  baseURL?: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
  tools?: ToolDefinition[];
  timeoutMs?: number;
}

/** The plugin contract every adapter must implement */
export interface AgentAdapter {
  readonly providerId: string;
  invoke(messages: Message[], config: AdapterConfig): Promise<AgentResponse>;
  estimateCost(response: AgentResponse, model: string): number;
}
