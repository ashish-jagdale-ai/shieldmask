import { DetectionResult, SanitizerOptions } from './types';
import { scanAndSanitize } from './engine';

export class SanitizerClient {
  private worker: Worker | null = null;
  private isWorkerSupported: boolean;

  constructor() {
    this.isWorkerSupported = typeof window !== 'undefined' && typeof Worker !== 'undefined';
    if (this.isWorkerSupported) {
      try {
        this.worker = new Worker(new URL('./worker.ts', import.meta.url), {
          type: 'module',
        });
      } catch {
        this.worker = null;
      }
    }
  }

  public async process(text: string, options: SanitizerOptions): Promise<DetectionResult> {
    // If worker is available, run in Web Worker
    if (this.worker) {
      return new Promise<DetectionResult>((resolve) => {
        const workerInstance = this.worker;
        if (!workerInstance) {
          resolve(scanAndSanitize(text, options));
          return;
        }

        const handler = (e: MessageEvent) => {
          if (e.data && e.data.success) {
            workerInstance.removeEventListener('message', handler);
            resolve(e.data.result);
          } else {
            // Worker error fallback to synchronous execution
            workerInstance.removeEventListener('message', handler);
            resolve(scanAndSanitize(text, options));
          }
        };

        workerInstance.addEventListener('message', handler);
        workerInstance.postMessage({ text, options });
      });
    }

    // Synchronous fallback (essential for testing and environments where Worker is unavailable)
    return Promise.resolve(scanAndSanitize(text, options));
  }

  public destroy(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
