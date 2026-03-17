/**
 * Named exit code constants — CI systems depend on these being stable and documented.
 */
export const ExitCode = {
  /** All scenarios passed */
  SUCCESS: 0,
  /** One or more scenarios failed assertions or budget */
  SCENARIOS_FAILED: 1,
  /** Configuration or file-loading error */
  CONFIG_ERROR: 2,
  /** Adapter / network error (unrecoverable) */
  ADAPTER_ERROR: 3,
  /** Invalid CLI usage / bad flags */
  INVALID_USAGE: 78,
} as const;

export type ExitCodeValue = (typeof ExitCode)[keyof typeof ExitCode];
