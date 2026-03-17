/**
 * Scenario file loader — reads YAML/JSON files and validates them.
 */
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { createRequire } from 'node:module';
import yaml from 'js-yaml';
import type { Scenario } from '../types/scenario.js';
import { validateScenario } from '../utils/schema-validator.js';
import { HarnessError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const require = createRequire(import.meta.url);

export function loadScenarioFile(filePath: string): Scenario {
  const absolutePath = resolve(filePath);
  logger.debug(`Loading scenario file: ${absolutePath}`);

  let raw: string;
  try {
    raw = readFileSync(absolutePath, 'utf-8');
  } catch (err) {
    throw new HarnessError(
      `Scenario file not found: ${absolutePath}`,
      'SCENARIO_FILE_NOT_FOUND',
      err,
    );
  }

  const ext = extname(absolutePath).toLowerCase();
  let parsed: unknown;

  try {
    if (ext === '.yaml' || ext === '.yml') {
      parsed = yaml.load(raw);
    } else if (ext === '.json') {
      parsed = JSON.parse(raw) as unknown;
    } else {
      throw new HarnessError(
        `Unsupported scenario file extension "${ext}". Use .yaml, .yml, or .json`,
        'SCENARIO_PARSE_ERROR',
      );
    }
  } catch (err) {
    if (err instanceof HarnessError) throw err;
    throw new HarnessError(
      `Failed to parse scenario file: ${absolutePath}`,
      'SCENARIO_PARSE_ERROR',
      err,
    );
  }

  const result = validateScenario(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new HarnessError(
      `Scenario validation failed in ${absolutePath}:\n${issues}`,
      'SCENARIO_VALIDATION_ERROR',
    );
  }

  return result.data as Scenario;
}

export function loadScenarioFiles(filePaths: string[]): Scenario[] {
  return filePaths.map((fp) => loadScenarioFile(fp));
}
