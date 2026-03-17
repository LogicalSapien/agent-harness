# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-03-17

### Added

- Core scenario runner with multi-step conversation support
- Statistical scoring (`runs` + `passThreshold`) for flaky agent detection
- Budget enforcement (cost, latency, token limits)
- Anthropic Claude adapter (`@anthropic-ai/sdk`)
- OpenAI adapter with `baseURL` support for compatible endpoints
- Deterministic mock adapter for offline testing
- Assertion types: `tool-call-sequence`, `tool-call-includes`, `tool-call-arguments`, `json-schema`, `regex`, `semantic-similarity`, `custom`
- CLI commands: `run`, `validate`, `report`
- Output formats: `pretty`, `json`, `tap`
- YAML and JSON scenario file support with Zod validation
- GitHub Actions CI workflow and example drop-in workflow
- Programmatic API (`runScenarios`, `loadScenarioFiles`, `registerAdapter`, `registerAsserter`)
- Typed exit codes for CI integration
- Examples: Claude weather agent, OpenAI math agent with statistical scoring
