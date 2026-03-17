# Assertion Types Reference

## `tool-call-sequence`

Assert that tools were called in an exact order.

```yaml
- type: tool-call-sequence
  config:
    sequence: [search_web, summarise]
```

| Config | Type | Description |
|--------|------|-------------|
| `sequence` | string[] | Expected tool names in order |

---

## `tool-call-includes`

Assert that a specific tool was called (order-independent).

```yaml
- type: tool-call-includes
  config:
    tool: get_weather
    minTimes: 1
    maxTimes: 3
```

| Config | Type | Default | Description |
|--------|------|---------|-------------|
| `tool` | string | ✅ | Tool name to look for |
| `minTimes` | number | 1 | Minimum number of calls |
| `maxTimes` | number | unlimited | Maximum number of calls |

---

## `tool-call-arguments`

Assert that a tool was called with specific argument values.

```yaml
- type: tool-call-arguments
  config:
    tool: search_web
    arguments:
      query: TypeScript
    matchMode: subset
```

| Config | Type | Default | Description |
|--------|------|---------|-------------|
| `tool` | string | ✅ | Tool name |
| `arguments` | object | ✅ | Expected argument values |
| `matchMode` | `exact` \| `subset` | `subset` | Whether all args must match or just the ones specified |

---

## `json-schema`

Validate the response content or tool arguments against a JSON Schema.

```yaml
- type: json-schema
  config:
    target: content
    schema:
      type: object
      properties:
        answer: { type: string }
      required: [answer]
```

| Config | Type | Default | Description |
|--------|------|---------|-------------|
| `schema` | object | ✅ | JSON Schema to validate against |
| `target` | `content` \| `toolCallArguments` | `content` | What to validate |
| `tool` | string | first tool | When `target=toolCallArguments`, which tool's args to validate |

---

## `regex`

Match a regular expression against the response text.

```yaml
- type: regex
  config:
    pattern: "(temperature|degrees|°)"
    flags: i
    invert: false
```

| Config | Type | Default | Description |
|--------|------|---------|-------------|
| `pattern` | string | ✅ | RegExp pattern |
| `flags` | string | `""` | RegExp flags (e.g. `i`, `g`) |
| `invert` | boolean | `false` | Fail if pattern matches (assert absence) |

---

## `semantic-similarity`

Check that the response is semantically close to an expected string using cosine similarity on word-frequency vectors. No API key required.

```yaml
- type: semantic-similarity
  config:
    expected: The capital of France is Paris
    threshold: 0.7
```

| Config | Type | Default | Description |
|--------|------|---------|-------------|
| `expected` | string | ✅ | Expected meaning (not exact text) |
| `threshold` | number | `0.7` | Minimum cosine similarity (0–1) |

---

## `custom`

Provide your own assertion function or module.

```yaml
# Via module path (YAML-compatible)
- type: custom
  config:
    module: ./my-asserter.js

# Via inline function (programmatic API only)
- type: custom
  config:
    fn: (response) => response.toolCallsEmitted.length > 0
```

Your module must export a default function or `assert` function:

```typescript
// my-asserter.ts
import type { AgentResponse } from 'agent-harness';

export default function(response: AgentResponse): { pass: boolean; message?: string } {
  const hasContent = response.messages.at(-1)?.content.length ?? 0 > 10;
  return {
    pass: hasContent,
    message: hasContent ? 'Response has sufficient content' : 'Response too short',
  };
}
```
