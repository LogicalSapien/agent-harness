# Contributing to agent-harness

Thank you for your interest in contributing!

## Setup

```bash
git clone https://github.com/LogicalSapien/agent-harness.git
cd agent-harness
npm ci
npm test
```

## Development workflow

```bash
npm run build:watch   # TypeScript watch mode
npm run test:watch    # Jest watch mode
npm run typecheck     # Type-check without building
npm run lint          # ESLint
```

## Adding a new adapter

1. Create `src/adapters/my-provider.ts` implementing `AgentAdapter`
2. Register it in `src/adapters/index.ts`
3. Add unit tests in `tests/unit/`
4. Document it in `README.md`

See [docs/adapter-authoring.md](docs/adapter-authoring.md) for full guidance.

## Adding a new assertion type

1. Create `src/assertions/my-assertion.ts` implementing `Asserter`
2. Register it in `src/assertions/index.ts`
3. Add unit tests in `tests/unit/assertions/`
4. Document it in `docs/assertion-types.md`

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add semantic similarity asserter
fix: handle empty tool call list in sequence asserter
docs: update scenario reference for budget fields
test: add edge cases for json-schema asserter
```

## Pull request checklist

- [ ] Tests pass (`npm test`)
- [ ] Types check (`npm run typecheck`)
- [ ] New public APIs have JSDoc comments
- [ ] Docs updated if behaviour changed
- [ ] CHANGELOG.md updated
