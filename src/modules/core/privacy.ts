import type { LocalPrivacyCapabilities } from './types';

const trackedObjectUrls = new Set<string>();

export const PRIVACY_POLICY = {
  mode: 'local-only' as const,
  summary:
    'Files opened in PixelRevive Studio stay inside your browser memory using ephemeral local Object URLs. No image or video bytes are uploaded to remote servers.',
  guarantees: [
    'Zero server uploads during file inspection, validation, and preview staging.',
    'Ephemeral in-memory Object URLs are revoked automatically when media is cleared or replaced.',
    'Future restoration engines are architected for local WebAssembly and WebGPU execution first.',
  ],
};

export function createTrackedObjectUrl(blob: Blob): string {
  const url = URL.createObjectURL(blob);
  trackedObjectUrls.add(url);
  return url;
}

export function revokeTrackedObjectUrl(url: string | null | undefined): void {
  if (!url) return;
  if (trackedObjectUrls.has(url)) {
    URL.revokeObjectURL(url);
    trackedObjectUrls.delete(url);
  }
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

  return {
    localExecutionEnforced: true,
    externalUploadsAllowed: false,
    fileReaderAvailable: hasWindow && typeof FileReader !== 'undefined',
    canvasAvailable: hasWindow && typeof HTMLCanvasElement !== 'undefined',
    webAssemblyAvailable: typeof WebAssembly !== 'undefined',
    webGpuAvailable: hasNavigator && 'gpu' in navigator,
    activeObjectUrlCount: trackedObjectUrls.size,
  };
}
