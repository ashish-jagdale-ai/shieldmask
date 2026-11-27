import { scanAndSanitize } from './engine';
import { SanitizerOptions, DetectionResult } from './types';

// Web worker message handler
self.onmessage = (e: MessageEvent<{ text: string; options: SanitizerOptions }>) => {
  const { text, options } = e.data;
  try {
    const result: DetectionResult = scanAndSanitize(text, options);
    self.postMessage({ success: true, result });
  } catch (err: unknown) {
    self.postMessage({
      success: false,
      error: err instanceof Error ? err.message : 'Unknown worker error',
    });
  }
};
