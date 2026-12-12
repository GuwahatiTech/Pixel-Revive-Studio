import type { LocalPrivacyCapabilities } from './types';

const trackedObjectUrls = new Set<string>();

export const PRIVACY_POLICY = {
  mode: 'local-first' as const,
  summary:
    'Stage 1 is designed to inspect and stage media locally in browser memory using ephemeral Object URLs, with no media upload endpoints configured. Browser-level network isolation is not technically enforced or verified at runtime.',
  guarantees: [
    'Stage 1 workflows decode and inspect media locally without calling remote media upload endpoints.',
    'Ephemeral in-memory Object URLs are tracked and revoked on replacement, clearing, decode errors, and unload.',
    'Future restoration engines are architected for local WebAssembly and WebGPU execution wherever practical.',
  ],
};

export function createTrackedObjectUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  trackedObjectUrls.add(url);
  return url;
}

export function revokeTrackedObjectUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (trackedObjectUrls.has(url)) {
    URL.revokeObjectURL(url);
    trackedObjectUrls.delete(url);
    return true;
  }
  return false;
}

export function revokeAllTrackedObjectUrls(): number {
  const count = trackedObjectUrls.size;
  for (const url of trackedObjectUrls) {
    URL.revokeObjectURL(url);
  }
  trackedObjectUrls.clear();
  return count;
}

export function getTrackedObjectUrlCount(): number {
  return trackedObjectUrls.size;
}

export function inspectLocalCapabilities(): LocalPrivacyCapabilities {
  const hasWindow = typeof window !== 'undefined';
  const hasNavigator = typeof navigator !== 'undefined';
  const hasObjectUrlApi =
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function' &&
    typeof URL.revokeObjectURL === 'function';

  return {
    networkIsolationVerified: false,
    objectUrlApiAvailable: hasObjectUrlApi,
    fileReaderAvailable: hasWindow && typeof FileReader !== 'undefined',
    canvasAvailable: hasWindow && typeof HTMLCanvasElement !== 'undefined',
    webAssemblyAvailable: typeof WebAssembly !== 'undefined',
    webGpuAvailable: hasNavigator && 'gpu' in navigator,
    activeObjectUrlCount: trackedObjectUrls.size,
  };
}
