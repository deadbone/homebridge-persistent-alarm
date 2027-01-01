import { rmSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleAlarm, createLogger, ManualClock, temporaryDirectory } from './helpers.js';
import { PluginLogger } from '../src/utils/logger.js';
import { PersistentAlarmStore } from '../src/services/persistence.js';
import { AlarmController } from '../src/services/alarm-controller.js';
import type { AlarmControllerCallbacks } from '../src/services/alarm-controller.js';

describe('AlarmController', () => {
  let directories: string[] = [];
  let controllers: AlarmController[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    directories = [];
    controllers = [];
  });

  afterEach(() => {
    for (const controller of controllers) {
      controller.stop();
    }
    vi.useRealTimers();
    for (const directory of directories) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('creates a persistent schedule when the trigger switch turns ON', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();

    expect(harness.controller.getState().triggerAt).toBe('2026-07-21T08:01:00.000Z');
    expect(harness.trigger).toHaveBeenCalledWith(true);
    expect(harness.countdown).toHaveBeenLastCalledWith('2026-07-21T08:01:00.000Z', 60);

    await vi.advanceTimersByTimeAsync(500);
    expect(harness.trigger).toHaveBeenLastCalledWith(false);
  });

  it('does not cancel when the trigger switch returns OFF', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();
    const triggerAt = harness.controller.getState().triggerAt;

    await harness.controller.triggerSwitchOff();

    expect(harness.controller.getState().triggerAt).toBe(triggerAt);
  });

  it('replaces an existing schedule when triggered twice', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();
    harness.clock.advance(30);
    await harness.controller.trigger();

    expect(harness.controller.getState().triggerAt).toBe('2026-07-21T08:01:30.000Z');
    expect(harness.controller.getState().completedTriggers).toBe(0);
  });

  it('runs once and resets the motion sensor', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();

    harness.clock.advance(60);
    await harness.controller.checkTrigger();
    expect(harness.motion).toHaveBeenLastCalledWith(true);
    expect(harness.controller.getState().triggerAt).toBeNull();
    expect(harness.controller.getState().completedTriggers).toBe(1);

    harness.clock.advance(10);
    await harness.controller.checkSensor();
    expect(harness.motion).toHaveBeenLastCalledWith(false);
    expect(harness.controller.getState().sensorActiveUntil).toBeNull();
  });

  it('uses theoretical cadence for fixed count repeats', async () => {
    const harness = await createHarness({ repeatMode: 'count', repeatCount: 3 });
    await harness.controller.trigger();

    harness.clock.set('2026-07-21T08:01:05.000Z');
    await harness.controller.checkTrigger();

    expect(harness.controller.getState().completedTriggers).toBe(1);
    expect(harness.controller.getState().triggerAt).toBe('2026-07-21T08:02:00.000Z');
  });

  it('forces a clean motion cycle when repeat delay overlaps motion duration', async () => {
    const harness = await createHarness({
      delaySeconds: 5,
      motionDurationSeconds: 10,
      repeatMode: 'count',
      repeatCount: 2,
    });
    await harness.controller.trigger();

    harness.clock.advance(5);
    await harness.controller.checkTrigger();
    harness.clock.advance(5);
    await harness.controller.checkTrigger();

    expect(harness.motion.mock.calls).toContainEqual([false]);
    expect(harness.motion.mock.calls.at(-2)).toEqual([false]);
    expect(harness.motion.mock.calls.at(-1)).toEqual([true]);
    expect(harness.controller.getState().completedTriggers).toBe(2);
    expect(harness.controller.getState().triggerAt).toBeNull();
  });

  it('cancels schedules and active sensors only through reset', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();
    await harness.controller.cancel();

    expect(harness.controller.getState()).toMatchObject({
      triggerAt: null,
      sensorActiveUntil: null,
      completedTriggers: 0,
    });
    expect(harness.motion).toHaveBeenLastCalledWith(false);
    expect(harness.cancel).toHaveBeenCalledWith(true);
    expect(harness.countdown).toHaveBeenLastCalledWith(null, null);
  });

  it('restores future schedules from persistence', async () => {
    const first = await createHarness();
    await first.controller.trigger();

    const second = await createHarness({}, first.directory);
    await second.controller.restore();

    expect(second.controller.getState().triggerAt).toBe('2026-07-21T08:01:00.000Z');
    expect(second.trigger).toHaveBeenCalledWith(false);
    expect(second.countdown).toHaveBeenCalledWith('2026-07-21T08:01:00.000Z', 60);
  });

  it('waits a minute and coalesces missed triggers including occurrences during recovery', async () => {
    const first = await createHarness({ repeatMode: 'count', repeatCount: 4 });
    await first.controller.trigger();
    first.controller.stop();

    const second = await createHarness({}, first.directory);
    second.clock.set('2026-07-21T08:02:30.000Z');
    const due = vi.spyOn(second.controller, 'checkTrigger');
    await second.controller.restore();
    await vi.advanceTimersByTimeAsync(59_999);
    expect(second.motion).not.toHaveBeenCalledWith(true);
    expect(second.controller.getState().triggerAt).toBe('2026-07-21T08:01:00.000Z');

    second.clock.advance(60);
    await vi.advanceTimersByTimeAsync(1);
    expect(due).toHaveBeenCalledOnce();
    await due.mock.results[0]?.value;
    expect(second.motion.mock.calls).toEqual([[false], [true]]);
    expect(second.controller.getState().completedTriggers).toBe(3);
    expect(second.controller.getState().triggerAt).toBe('2026-07-21T08:04:00.000Z');
    expect(second.countdown).toHaveBeenLastCalledWith('2026-07-21T08:04:00.000Z', 60);
  });

  it.each(['cancel', 'stop', 'trigger'] as const)('clears pending recovery on %s', async (action) => {
    const harness = await createHarness({ delaySeconds: 120 });
    await harness.controller.trigger();
    harness.controller.stop();
    harness.clock.advance(120);
    await harness.controller.restore();
    const due = vi.spyOn(harness.controller, 'checkTrigger');
    await harness.controller[action]();
    harness.clock.advance(60);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(due).not.toHaveBeenCalled();
    expect(harness.motion).not.toHaveBeenCalledWith(true);
  });

  it('turns motion off on time even when the motion save fails', async () => {
    const harness = await createHarness();
    await harness.controller.trigger();
    harness.clock.advance(60);
    vi.spyOn(harness.store, 'setAlarm').mockRejectedValueOnce(new Error('disk full'));
    await expect(harness.controller.checkTrigger()).rejects.toThrow('disk full');
    expect(harness.motion).toHaveBeenLastCalledWith(true);
    const reset = vi.spyOn(harness.controller, 'checkSensor');
    harness.clock.advance(10);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(reset).toHaveBeenCalledOnce();
    await reset.mock.results[0]?.value;
    expect(harness.motion).toHaveBeenLastCalledWith(false);
  });

  async function createHarness(overrides = {}, existingDirectory?: string) {
    const directory = existingDirectory ?? temporaryDirectory();
    if (!existingDirectory) {
      directories.push(directory);
    }
    const log = createLogger();
    const logger = new PluginLogger(log, true);
    const store = new PersistentAlarmStore(directory, logger);
    await store.load(['washing-machine']);
    const clock = new ManualClock();
    const motion = vi.fn();
    const trigger = vi.fn();
    const cancel = vi.fn();
    const countdown = vi.fn();
    const callbacks: AlarmControllerCallbacks = {
      updateMotion: motion,
      updateTriggerSwitch: trigger,
      updateCancelSwitch: cancel,
      updateCountdown: countdown,
    };
    const controller = new AlarmController({ ...sampleAlarm, ...overrides }, store, clock, logger, callbacks);
    controllers.push(controller);
    return { directory, store, clock, controller, motion, trigger, cancel, countdown };
  }
});
