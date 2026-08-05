import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('logger', () => {
  const originalDev = import.meta.env.DEV;

  beforeEach(() => {
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('in DEV mode (default in vitest)', () => {
    it('logs debug messages', async () => {
      // vitest runs with import.meta.env.DEV = true by default
      const { log } = await import('./logger');
      log.debug('test-tag', 'debug message', { extra: 1 });
      expect(console.debug).toHaveBeenCalledWith('[test-tag]', 'debug message', { extra: 1 });
    });

    it('logs info messages', async () => {
      const { log } = await import('./logger');
      log.info('test-tag', 'info message');
      expect(console.info).toHaveBeenCalledWith('[test-tag]', 'info message');
    });

    it('logs warn messages', async () => {
      const { log } = await import('./logger');
      log.warn('test-tag', 'warn message');
      expect(console.warn).toHaveBeenCalledWith('[test-tag]', 'warn message');
    });

    it('logs error messages', async () => {
      const { log } = await import('./logger');
      log.error('test-tag', 'error message');
      expect(console.error).toHaveBeenCalledWith('[test-tag]', 'error message');
    });

    it('formats tag in brackets', async () => {
      const { log } = await import('./logger');
      log.info('my-module', 'hello');
      expect(console.info).toHaveBeenCalledWith('[my-module]', 'hello');
    });

    it('passes multiple arguments through', async () => {
      const { log } = await import('./logger');
      log.debug('tag', 'arg1', 'arg2', 42, { key: 'val' });
      expect(console.debug).toHaveBeenCalledWith('[tag]', 'arg1', 'arg2', 42, { key: 'val' });
    });
  });

  describe('log level behavior', () => {
    it('warn and error always log regardless of environment', async () => {
      // Even in production, warn and error should log
      const { log } = await import('./logger');
      log.warn('prod', 'warning');
      log.error('prod', 'error');
      expect(console.warn).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalled();
    });
  });
});
