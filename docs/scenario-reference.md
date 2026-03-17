# Scenario File Reference

Scenario files can be `.yaml`, `.yml`, or `.json`. All fields below are available.

## Top-level fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ | Unique scenario identifier (used with `--id` flag) |
| `name` | string | ✅ | Human-readable name shown in reports |
| `description` | string | | Optional longer description |
| `tags` | string[] | | Tags for filtering with `--tag` |
| `adapter` | string | ✅ | Adapter id: `anthropic`, `openai`, or a custom id |
| `adapterConfig` | object | ✅ | Model and provider settings |
| `steps` | Step[] | ✅ | Ordered list of conversation steps |
| `budget` | Budget | | Cost and latency limits |
| `scoring` | Scoring | | Multi-run statistical settings |

## `adapterConfig`

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `model` | string | ✅ | Model identifier (e.g. `claude-3-haiku-20240307`) |
| `apiKey` | string | env var | Override API key (prefer env vars) |
| `baseURL` | string | | Custom endpoint for OpenAI-compatible providers |
| `maxTokens` | number | 1024 | Max output tokens |
| `temperature` | number | provider default | Sampling temperature (0–2) |
| `systemPrompt` | string | | System message |
| `tools` | Tool[] | | Tool definitions available to the agent |
| `timeoutMs` | number | 120000 | Per-invocation timeout |

## `steps[]`

Each step represents one user turn + agent response cycle.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ | Unique step id within the scenario |
| `description` | string | | Optional description |
| `input` | Message[] | ✅ | Messages to inject as the user turn |
| `assertions` | Assertion[] | ✅ | Assertions to evaluate against the response |

### Message format

```yaml
- role: user        # user | assistant | tool
  content: "Hello"
  toolCallId: "tc1" # required when role=tool
```

## `budget`

| Field | Type | Description |
|-------|------|-------------|
| `maxCostUsd` | number | Maximum total cost in USD |
| `maxLatencyMs` | number | Maximum total wall-clock time in ms |
| `maxInputTokens` | number | Maximum input tokens |
| `maxOutputTokens` | number | Maximum output tokens |

## `scoring`

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `runs` | number | 1 | How many times to run the full scenario |
| `passThreshold` | number | 1.0 | Fraction of runs that must pass (0–1) |

**Example:** To allow 1 failure in 10 runs:

```yaml
scoring:
  runs: 10
  passThreshold: 0.9
```

## Full example

```yaml
id: my-agent-scenario
name: My Agent Smoke Test
tags: [smoke, production]
adapter: anthropic
adapterConfig:
  model: claude-3-haiku-20240307
  systemPrompt: You are a helpful assistant.
  tools:
    - name: search_web
      description: Search the web
      inputSchema:
        type: object
        properties:
          query: { type: string }
        required: [query]
steps:
  - id: search-step
    input:
      - role: user
        content: Search for recent TypeScript news
    assertions:
      - type: tool-call-includes
        config:
          tool: search_web
      - type: regex
        config:
          pattern: TypeScript
          flags: i
budget:
  maxCostUsd: 0.01
  maxLatencyMs: 10000
scoring:
  runs: 3
  passThreshold: 1.0
```
