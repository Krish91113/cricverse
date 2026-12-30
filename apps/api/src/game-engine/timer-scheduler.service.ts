import { Injectable, OnModuleDestroy } from '@nestjs/common';

/**
 * Single-instance server-side timer scheduler for authoritative turn/bid deadlines.
 * Keys prevent duplicate timers from firing for the same match step (FRD §12.3).
 */
@Injectable()
export class TimerSchedulerService implements OnModuleDestroy {
  private readonly timers = new Map<string, NodeJS.Timeout>();

  schedule(key: string, delayMs: number, callback: () => void | Promise<void>): void {
    this.cancel(key);
    const safeDelay = Math.max(0, delayMs);
    const handle = setTimeout(() => {
      this.timers.delete(key);
      Promise.resolve(callback()).catch((err) => {
        console.error(`[TimerScheduler] Error executing timer "${key}":`, err);
      });
    }, safeDelay);
    this.timers.set(key, handle);
  }

  cancel(key: string): void {
    const existing = this.timers.get(key);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(key);
    }
  }

  cancelByPrefix(prefix: string): void {
    for (const [key, handle] of this.timers.entries()) {
      if (key.startsWith(prefix)) {
        clearTimeout(handle);
        this.timers.delete(key);
      }
    }
  }

  onModuleDestroy(): void {
    for (const handle of this.timers.values()) {
      clearTimeout(handle);
    }
    this.timers.clear();
  }
}
