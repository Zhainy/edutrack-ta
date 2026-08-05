/**
 * Leveled logger controlled by environment.
 * - DEV mode: shows all levels (debug, info, warn, error)
 * - Production: only warn and error
 *
 * Usage:
 *   import { log } from '@/shared/lib/logger';
 *   log.debug('ingestion', 'Parsing file', fileName);
 *   log.warn('matcher', 'No match found for', studentName);
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const CURRENT_LEVEL: LogLevel = import.meta.env.DEV ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[CURRENT_LEVEL];
}

export const log = {
  debug: (tag: string, ...args: unknown[]): void => {
    if (shouldLog('debug')) console.debug(`[${tag}]`, ...args);
  },
  info: (tag: string, ...args: unknown[]): void => {
    if (shouldLog('info')) console.info(`[${tag}]`, ...args);
  },
  warn: (tag: string, ...args: unknown[]): void => {
    if (shouldLog('warn')) console.warn(`[${tag}]`, ...args);
  },
  error: (tag: string, ...args: unknown[]): void => {
    if (shouldLog('error')) console.error(`[${tag}]`, ...args);
  },
};
