import { resolveStudioAssetUrl } from '../core/assets';
import type { EngineModuleDescriptor } from '../core/types';

export interface VideoAssetState {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationSeconds: number;
  objectUrl: string;
  loadedAt: string;
  isSample: boolean;
}

export interface VideoFrameWindow {
  startTimeSeconds: number;
  endTimeSeconds: number;
  estimatedFrameCount: number;
}

/**
 * Contract for future Phase 3 local frame extraction & demuxing engine.
 */
export interface VideoFrameExtractionEngine {
  readonly id: string;
  readonly status: 'planned';
  extractFrame(source: Blob, timestampSeconds: number): Promise<ImageBitmap>;
}

/**
 * Contract for future Phase 3 temporal stabilization & motion analysis engine.
 */
export interface VideoTemporalDetectionEngine {
  readonly id: string;
  readonly status: 'planned';
  analyzeMotionVectors(window: VideoFrameWindow): Promise<{ sceneCutTimestamps: number[] }>;
}

/**
 * Contract for future Phase 3 multi-frame video restoration engine.
 */
export interface VideoRestorationEngine {
  readonly id: string;
  readonly status: 'planned';
  restoreClip(
    source: Blob,
    options: {
      temporalDenoise?: boolean;
      deinterlace?: boolean;
      targetScale?: 1 | 2;
      onProgress?: (percent: number, stage: string) => void;
    }
  ): Promise<Blob>;
}

export const VIDEO_PREVIEW_REFERENCE_STILL = {
  url: resolveStudioAssetUrl('src/assets/images/sample_cinema_frame_1797090606391.jpg'),
  alt: 'Cinematic dusk street reference frame for the Video Restoration workspace preview',
} as const;

export const VIDEO_ENGINE_MODULES: readonly EngineModuleDescriptor[] = [
  {
    id: 'vid-local-ingestion',
    name: 'Local Video Container Inspector',
    domain: 'video',
    category: 'Ingestion',
    targetPhase: 'Stage 1',
    status: 'foundation-ready',
    executionMode: 'Local Browser',
    summary: 'Validates local video files, reads stream dimensions and duration, and mounts the Original stream monitor.',
  },
  {
    id: 'vid-frame-demuxer',
    name: 'Frame Extraction & Timeline Decoder',
    domain: 'video',
    category: 'Selection',
    targetPhase: 'Phase 3',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Frame-accurate seeking, range trimming, and WebCodecs / FFmpeg.wasm frame buffer extraction.',
  },
  {
    id: 'vid-temporal-detection',
    name: 'Temporal Artifact & Flicker Detector',
    domain: 'video',
    category: 'Detection',
    targetPhase: 'Phase 3',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Detects interlacing combs, gate weave, dust bursts, and temporal flicker across adjacent frames.',
  },
  {
    id: 'vid-restoration-engine',
    name: 'Multi-Frame Video Restoration Engine',
    domain: 'video',
    category: 'Restoration',
    targetPhase: 'Phase 3',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Motion-compensated temporal denoising, deinterlacing, and detail reconstruction outputting to Processed Stream.',
  },
] as const;
