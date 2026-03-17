/**
 * Structured logger — respects --quiet and --debug flags.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 99,
};

let currentLevel: LogLevel = 'info';

export const logger = {
  setLevel(level: LogLevel): void {
    currentLevel = level;
  },

  getLevel(): LogLevel {
    return currentLevel;
  },

  debug(message: string, meta?: unknown): void {
    if (LEVELS[currentLevel] <= LEVELS['debug']) {
      process.stderr.write(`[DEBUG] ${message}${meta ? ' ' + JSON.stringify(meta) : ''}\n`);
    }
  },

  info(message: string, meta?: unknown): void {
    if (LEVELS[currentLevel] <= LEVELS['info']) {
      process.stderr.write(`[INFO]  ${message}${meta ? ' ' + JSON.stringify(meta) : ''}\n`);
    }
  },

  warn(message: string, meta?: unknown): void {
    if (LEVELS[currentLevel] <= LEVELS['warn']) {
      process.stderr.write(`[WARN]  ${message}${meta ? ' ' + JSON.stringify(meta) : ''}\n`);
    }
  },

  error(message: string, meta?: unknown): void {
    if (LEVELS[currentLevel] <= LEVELS['error']) {
      process.stderr.write(`[ERROR] ${message}${meta ? ' ' + JSON.stringify(meta) : ''}\n`);
    }
  },
};
