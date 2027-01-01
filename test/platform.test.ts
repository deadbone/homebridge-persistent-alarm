import { rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { API, Logging, PlatformAccessory } from 'homebridge';
import { PersistentAlarmPlatform } from '../src/platform.js';
import { AlarmController } from '../src/services/alarm-controller.js';
import { emptyAlarmState } from '../src/services/state.js';
import { createLogger, temporaryDirectory } from './helpers.js';

const valid = { id: 'timer', name: 'Timer', delay: { minutes: 1 }, motionDurationSeconds: 10 };
const saved = { ...emptyAlarmState(), triggerAt: '2030-01-01T00:00:00.000Z', scheduleDelaySeconds: 60 };
const directories: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('PersistentAlarmPlatform startup', () => {
  it('keeps the first valid entry per ID and preserves skipped accessories and saved schedules', async () => {
    const { platform, log, start, cache } = setup([
      { ...valid, id: 'broken', delay: { hours: 0, minutes: 0, seconds: 0 } },
      valid,
      { ...valid, name: 'Duplicate' },
      { ...valid, id: 'later' },
    ]);
    cache('broken');
    cache('removed');
    await platform.store.setAlarm('broken', saved);
    await platform.store.setAlarm('removed', saved);
    await start();

    expect(log.error).toHaveBeenCalledWith('[%s] %s', 'broken', expect.stringContaining('alarms[0].delay'));
    expect(log.error).toHaveBeenCalledWith('[%s] %s', 'timer', expect.stringContaining('alarms[2].id'));
    expect(platform.configData.alarms.map(a => a.name)).toEqual(['Timer', 'Timer']);
    expect(platform.accessories.has('broken')).toBe(true);
    expect(platform.accessories.has('removed')).toBe(false);
    expect(platform.accessories.size).toBe(7);
    expect(JSON.parse(await readFile(platform.store.filePath, 'utf8')).alarms).toEqual({ broken: saved });
  });

  it.each([{ alarms: [null, valid] }, { alarms: [{ ...valid, id: '' }, valid] }, { alarms: 'invalid' }])(
    'defers cleanup when the configuration cannot identify all alarms ($alarms)', async ({ alarms }) => {
      const { platform, log, start, cache } = setup(alarms);
      cache('previous');
      await platform.store.setAlarm('previous', saved);
      await start();
      expect(log.error).toHaveBeenCalledOnce();
      expect(platform.accessories.has('previous')).toBe(true);
      expect(platform.store.getAlarm('previous')).toEqual(saved);
      expect(platform.accessories.size).toBe(Array.isArray(alarms) ? 4 : 1);
    },
  );

  it('restores subsequent alarms when one restoration fails', async () => {
    const { log, start, platform } = setup([valid, { ...valid, id: 'second' }]);
    const restore = vi.spyOn(AlarmController.prototype, 'restore').mockRejectedValueOnce(new Error('disk full'));
    await start();
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('Failed to restore'), 'timer', 'disk full');
    expect(restore).toHaveBeenCalledTimes(2);
    expect(platform.accessories.size).toBe(6);
  });
});

function setup(alarms: unknown) {
  const directory = temporaryDirectory();
  directories.push(directory);
  const log = createLogger();
  const api = {
    user: { persistPath: () => directory },
    on: vi.fn(),
    hap: { uuid: { generate: (key: string) => key }, Characteristic: {}, Service: {} },
    platformAccessory: class {
      public context = {};
      constructor(public displayName: string, public UUID: string) {}
      getService() { return this; }
      setCharacteristic() { return this; }
      getCharacteristic() { return this; }
      onGet() { return this; }
      onSet() { return this; }
      updateCharacteristic() { return this; }
    },
    registerPlatformAccessories: vi.fn(),
    unregisterPlatformAccessories: vi.fn(),
  };
  const platform = new PersistentAlarmPlatform(log as unknown as Logging, {
    platform: 'PersistentAlarm', name: 'Test', alarms,
  }, api as unknown as API);
  return {
    platform,
    log,
    start: () => platform['registerConfiguredAccessories'](),
    cache: (id: string) => platform.configureAccessory({
      UUID: id, displayName: id, context: { alarmId: id },
    } as PlatformAccessory),
  };
}
