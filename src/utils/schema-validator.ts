/**
 * Zod-based scenario file schema validation.
 */
import { z } from 'zod';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'tool']),
  content: z.string(),
  toolCalls: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        arguments: z.record(z.unknown()),
        result: z.unknown().optional(),
      }),
    )
    .optional(),
  toolCallId: z.string().optional(),
});

const AssertionSpecSchema = z.object({
  type: z.enum([
    'tool-call-sequence',
    'tool-call-includes',
    'tool-call-arguments',
    'json-schema',
    'regex',
    'semantic-similarity',
    'custom',
  ]),
  config: z.record(z.unknown()),
});

const ScenarioStepSchema = z.object({
  id: z.string().min(1),
  description: z.string().optional(),
  input: z.array(MessageSchema).min(1),
  assertions: z.array(AssertionSpecSchema),
});

const BudgetSpecSchema = z.object({
  maxCostUsd: z.number().positive().optional(),
  maxLatencyMs: z.number().positive().optional(),
  maxInputTokens: z.number().int().positive().optional(),
  maxOutputTokens: z.number().int().positive().optional(),
});

const ScoringSpecSchema = z.object({
  runs: z.number().int().min(1).optional(),
  passThreshold: z.number().min(0).max(1).optional(),
});

const AdapterConfigSchema = z.object({
  model: z.string().min(1),
  apiKey: z.string().optional(),
  baseURL: z.string().url().optional(),
  maxTokens: z.number().int().positive().optional(),
  temperature: z.number().min(0).max(2).optional(),
  systemPrompt: z.string().optional(),
  tools: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        inputSchema: z.record(z.unknown()),
      }),
    )
    .optional(),
  timeoutMs: z.number().int().positive().optional(),
});

export const ScenarioSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  adapter: z.string().min(1),
  adapterConfig: AdapterConfigSchema,
  steps: z.array(ScenarioStepSchema).min(1),
  budget: BudgetSpecSchema.optional(),
  scoring: ScoringSpecSchema.optional(),
});

export type ScenarioInput = z.input<typeof ScenarioSchema>;

export function validateScenario(data: unknown): ReturnType<typeof ScenarioSchema.safeParse> {
  return ScenarioSchema.safeParse(data);
}
