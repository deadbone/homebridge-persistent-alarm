import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ManualClock } from './helpers.js';
import { AlarmScheduler } from '../src/services/scheduler.js';

describe('AlarmScheduler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('detects an advanced wall clock within 30 seconds without firing early', async () => {
    const clock = new ManualClock();
    const onDue = vi.fn();
    const scheduler = new AlarmScheduler(clock, onDue);
    scheduler.schedule(new Date(clock.now().getTime() + 3_600_000));
    clock.advance(30);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(onDue).not.toHaveBeenCalled();
    clock.advance(3600);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(onDue).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reports async due-handler errors without leaking rejected timer promises', async () => {
    const clock = new ManualClock();
    const onError = vi.fn();
    const scheduler = new AlarmScheduler(
      clock,
      async () => {
        throw new Error('store unavailable');
      },
      undefined,
      onError,
    );

    scheduler.schedule(clock.now());
    await vi.runOnlyPendingTimersAsync();

    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect((onError.mock.calls[0]?.[0] as Error).message).toBe('store unavailable');
  });
});
