import type { Clock } from './clock.js';

const CLOCK_RECHECK_MS = 30_000;

export class AlarmScheduler {
  private timer: NodeJS.Timeout | undefined;

  public constructor(
    private readonly clock: Clock,
    private readonly onDue: () => void | Promise<void>,
    private readonly maxWaitMs: number = CLOCK_RECHECK_MS,
    private readonly onError: (error: unknown) => void = () => undefined,
  ) {}

  public schedule(target: Date): void {
    this.cancel();
    this.scheduleNext(target);
  }

  // Use elapsed time for startup recovery, even if the system clock jumps.
  public scheduleAfter(delayMs: number): void {
    this.cancel();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.runDue();
    }, delayMs);
  }

  public cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  private async runDue(): Promise<void> {
    try {
      await this.onDue();
    } catch (error) {
      this.onError(error);
    }
  }

  private scheduleNext(target: Date): void {
    const waitMs = Math.max(0, target.getTime() - this.clock.now().getTime());
    const boundedWait = Math.min(waitMs, this.maxWaitMs);
    this.timer = setTimeout(async () => {
      this.timer = undefined;
      if (this.clock.now().getTime() >= target.getTime()) {
        await this.runDue();
        return;
      }
      this.scheduleNext(target);
    }, boundedWait);
  }
}
