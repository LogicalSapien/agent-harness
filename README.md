# agent-harness

> A CI-native test harness for AI agents.
> Write scenarios once. Run them in every pull request.

[![CI](https://github.com/LogicalSapien/agent-harness/actions/workflows/ci.yml/badge.svg)](https://github.com/LogicalSapien/agent-harness/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/agent-harness.svg)](https://www.npmjs.com/package/agent-harness)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)](https://www.typescriptlang.org/)

---

## Why this exists

AI agents are non-deterministic. When you upgrade a model, refine a prompt, or swap providers, your agent's behaviour can silently degrade — tool-call sequences change, response shapes break, costs spike — and none of your existing tests catch it.

**agent-harness** gives you a structured way to define what your agent *should* do, run it repeatedly to measure consistency, and fail your CI pipeline if it drifts.

It is **not** a server, a dashboard, or an observability platform. It is a zero-dependency test runner that lives alongside your code.

---

## Quick start

```bash
npm install -D agent-harness
```

Write a scenario file:

```yaml
# weather-agent.scenario.yaml
id: weather-agent-smoke
name: Weather Agent Smoke Test
adapter: anthropic
adapterConfig:
  model: claude-3-haiku-20240307
  systemPrompt: You are a weather assistant. Always call get_weather before responding.
  tools:
    - name: get_weather
      description: Get weather for a city
      inputSchema:
        type: object
        properties:
          city: { type: string }
        required: [city]
steps:
  - id: ask-weather
    input:
      - role: user
        content: What is the weather in London?
    assertions:
      - type: tool-call-includes
        config:
          tool: get_weather
      - type: regex
        config:
          pattern: "(temperature|degrees|weather)"
          flags: i
budget:
  maxCostUsd: 0.01
  maxLatencyMs: 15000
```

Run it:

```bash
ANTHROPIC_API_KEY=sk-... npx agent-harness run
```

```
agent-harness
──────────────────────────────────────────────────

  ✓ Weather Agent Smoke Test
     p50: 1.2s  p95: 1.2s  avg cost: $0.0003

──────────────────────────────────────────────────
All 1 scenario(s) passed
Passed: 1  Failed: 0  Errored: 0  Duration: 1.3s
```

---

## How it works

```
Scenario file(s)
      │
      ▼
   Loader ──► Zod validation
      │
      ▼
   Runner ──► Adapter (Anthropic / OpenAI / custom)
      │              │
      │         Agent invocation
      │              │
      ▼              ▼
  Assertions ◄── AgentResponse
      │
      ▼
   Budget check
      │
      ▼
   Scorer (multi-run stats)
      │
      ▼
  RunReport ──► Pretty / JSON / TAP output
```

Each scenario runs one or more times. Results are aggregated into a `RunReport` with per-scenario pass rates, latency percentiles, and cost summaries.

---

## Assertion types

| Type | What it checks |
|------|---------------|
| `tool-call-sequence` | Tools were called in exact order |
| `tool-call-includes` | A specific tool was called (n times) |
| `tool-call-arguments` | A tool was called with expected args |
| `json-schema` | Response content matches a JSON Schema |
| `regex` | Response text matches a pattern |
| `semantic-similarity` | Response is semantically close to expected |
| `custom` | Your own function or module |

See [docs/assertion-types.md](docs/assertion-types.md) for full reference.

---

## CLI reference

```
COMMANDS
  run [pattern]      Run scenario files
  validate [pattern] Validate scenario files without running
  report <file>      Pretty-print a saved RunReport

RUN FLAGS
  --reporter <fmt>    pretty | json | tap  (default: pretty)
  --output, -o <file> Write RunReport JSON to this file
  --concurrency <n>   Run n scenarios in parallel (default: 1)
  --tag <tag...>      Only run scenarios with these tags
  --id <id>           Run a single scenario by id
  --runs <n>          Override scoring.runs for all scenarios
  --debug             Verbose logging
  --quiet             No output
  --fail-fast         Stop on first failure

EXIT CODES
  0   All scenarios passed
  1   One or more scenarios failed
  2   Configuration or file error
  3   Adapter / network error
  78  Invalid usage
```

---

## Statistical scoring

For flaky agents, run scenarios multiple times and set a pass threshold:

```yaml
scoring:
  runs: 10
  passThreshold: 0.9   # Pass if 9/10 runs succeed
```

The report shows `passRate`, `p50LatencyMs`, `p95LatencyMs`, and `meanCostUsd` across all runs.

---

## GitHub Actions

Add this to your workflow to run agent tests on every PR:

```yaml
- name: Run agent scenarios
  run: npx agent-harness run --output report.json
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

- name: Upload report
  if: always()
  uses: actions/upload-artifact@v4
  with:
    name: agent-test-report
    path: report.json
```

A ready-to-use workflow is in [examples/ci-workflow-example/](examples/ci-workflow-example/).

---

## Supported adapters

| ID | Provider | Env var |
|----|----------|---------|
| `anthropic` | Anthropic Claude | `ANTHROPIC_API_KEY` |
| `openai` | OpenAI / compatible | `OPENAI_API_KEY` |
| `mock` | Deterministic mock | none |

For OpenAI-compatible endpoints (Ollama, Together, etc.):

```yaml
adapterConfig:
  model: llama3
  baseURL: http://localhost:11434/v1
```

### Custom adapters

```typescript
import { registerAdapter } from 'agent-harness';

registerAdapter('my-provider', {
  providerId: 'my-provider',
  async invoke(messages, config) { /* ... */ },
  estimateCost(response, model) { return 0; },
});
```

---

## Programmatic API

```typescript
import { runScenarios, loadScenarioFiles } from 'agent-harness';

const scenarios = loadScenarioFiles(['./my-scenario.yaml']);
const report = await runScenarios(scenarios, { concurrency: 2 });

if (!report.passed) {
  console.error('Agent tests failed:', report.summary);
  process.exit(1);
}
```

---

## Scenario file reference

See [docs/scenario-reference.md](docs/scenario-reference.md) for the full schema.

---

## Roadmap

- [ ] LLM judge assertion (use a second model call to evaluate quality)
- [ ] Web UI for viewing report history
- [ ] Remote scenario storage
- [ ] Streaming response support
- [ ] Playwright/browser-use agent adapter

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Setup is three commands:

```bash
git clone https://github.com/LogicalSapien/agent-harness.git
cd agent-harness
npm ci && npm test
```

---

## License

MIT © [LogicalSapien](https://github.com/LogicalSapien)
