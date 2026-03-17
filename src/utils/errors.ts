/**
 * Typed error classes with exit-code mapping.
 */
import { ExitCode } from './exit-codes.js';

export type HarnessErrorCode =
  | 'SCENARIO_FILE_NOT_FOUND'
  | 'SCENARIO_PARSE_ERROR'
  | 'SCENARIO_VALIDATION_ERROR'
  | 'ADAPTER_NOT_FOUND'
  | 'ADAPTER_INVOKE_ERROR'
  | 'ADAPTER_TIMEOUT'
  | 'CONFIG_LOAD_ERROR'
  | 'ASSERTION_ERROR'
  | 'BUDGET_EXCEEDED'
  | 'UNKNOWN_ERROR';

const ERROR_EXIT_CODES: Record<HarnessErrorCode, number> = {
  SCENARIO_FILE_NOT_FOUND: ExitCode.CONFIG_ERROR,
  SCENARIO_PARSE_ERROR: ExitCode.CONFIG_ERROR,
  SCENARIO_VALIDATION_ERROR: ExitCode.CONFIG_ERROR,
  ADAPTER_NOT_FOUND: ExitCode.CONFIG_ERROR,
  ADAPTER_INVOKE_ERROR: ExitCode.ADAPTER_ERROR,
  ADAPTER_TIMEOUT: ExitCode.ADAPTER_ERROR,
  CONFIG_LOAD_ERROR: ExitCode.CONFIG_ERROR,
  ASSERTION_ERROR: ExitCode.SCENARIOS_FAILED,
  BUDGET_EXCEEDED: ExitCode.SCENARIOS_FAILED,
  UNKNOWN_ERROR: ExitCode.ADAPTER_ERROR,
};

export class HarnessError extends Error {
  readonly code: HarnessErrorCode;
  readonly exitCode: number;
  readonly cause?: unknown;

  constructor(message: string, code: HarnessErrorCode, cause?: unknown) {
    super(message);
    this.name = 'HarnessError';
    this.code = code;
    this.exitCode = ERROR_EXIT_CODES[code];
    this.cause = cause;

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, HarnessError.prototype);
  }

  static fromUnknown(err: unknown): HarnessError {
    if (err instanceof HarnessError) return err;
    const message = err instanceof Error ? err.message : String(err);
    return new HarnessError(message, 'UNKNOWN_ERROR', err);
  }
}
