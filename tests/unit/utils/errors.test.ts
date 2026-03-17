import { HarnessError } from '../../../src/utils/errors.js';
import { ExitCode } from '../../../src/utils/exit-codes.js';

describe('HarnessError', () => {
  it('sets code and exitCode correctly', () => {
    const err = new HarnessError('Not found', 'SCENARIO_FILE_NOT_FOUND');
    expect(err.code).toBe('SCENARIO_FILE_NOT_FOUND');
    expect(err.exitCode).toBe(ExitCode.CONFIG_ERROR);
    expect(err.name).toBe('HarnessError');
  });

  it('fromUnknown wraps plain errors', () => {
    const original = new Error('boom');
    const wrapped = HarnessError.fromUnknown(original);
    expect(wrapped).toBeInstanceOf(HarnessError);
    expect(wrapped.message).toBe('boom');
    expect(wrapped.code).toBe('UNKNOWN_ERROR');
  });

  it('fromUnknown passes through HarnessError unchanged', () => {
    const original = new HarnessError('original', 'ADAPTER_TIMEOUT');
    const wrapped = HarnessError.fromUnknown(original);
    expect(wrapped).toBe(original);
  });

  it('instanceof works correctly', () => {
    const err = new HarnessError('test', 'CONFIG_LOAD_ERROR');
    expect(err instanceof HarnessError).toBe(true);
    expect(err instanceof Error).toBe(true);
  });
});
