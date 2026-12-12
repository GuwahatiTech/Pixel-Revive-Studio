import { resolveStudioAssetUrl } from '../core/assets';
import type { EngineModuleDescriptor } from '../core/types';

export interface ImageAssetState {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  objectUrl: string;
  loadedAt: string;
  isSample: boolean;
}

export interface ImageRegionMask {
  id: string;
  kind: 'rectangle' | 'polygon' | 'brush';
  bounds: { x: number; y: number; width: number; height: number };
  featherPx: number;
}

export interface DetectedImageArtifact {
  id: string;
  kind: 'scratch' | 'dust' | 'sensor-noise' | 'motion-blur' | 'color-cast';
  confidence: number;
  bounds: { x: number; y: number; width: number; height: number };
}

/**
 * Contract for future Phase 2 interactive selection & masking engines.
 */
export interface ImageSelectionEngine {
  readonly id: string;
  readonly status: 'planned';
  createSelectionMask(source: ImageData, hint: ImageRegionMask): Promise<Uint8Array>;
}

/**
 * Contract for future Phase 2 defect & artifact detection engines.
 */
export interface ImageDetectionEngine {
  readonly id: string;
  readonly status: 'planned';
  analyzeImage(source: ImageData): Promise<DetectedImageArtifact[]>;
}

/**
 * Contract for future Phase 2 image restoration pipelines.
 */
export interface ImageRestorationEngine {
  readonly id: string;
  readonly status: 'planned';
  restore(
    source: ImageData,
    options: {
      denoiseStrength?: number;
      deblurStrength?: number;
      scratchRepair?: boolean;
      selectionMask?: Uint8Array | null;
      onProgress?: (percent: number, stage: string) => void;
    }
  ): Promise<ImageData>;
}

export const SAMPLE_IMAGE_ASSET = {
  name: 'archival_veranda_35mm.jpg',
  url: resolveStudioAssetUrl('src/assets/images/sample_archival_architecture_1797090605951.jpg'),
  mimeType: 'image/jpeg',
  description: 'Local archival architectural sample photograph for testing viewport comparison and metadata inspection.',
} as const;

export const IMAGE_ENGINE_MODULES: readonly EngineModuleDescriptor[] = [
  {
    id: 'img-local-ingestion',
    name: 'Local Image Ingestion & Decoder',
    domain: 'image',
    category: 'Ingestion',
    targetPhase: 'Stage 1',
    status: 'foundation-ready',
    executionMode: 'Local Browser',
    summary: 'Validates formats, decodes dimensions in-memory, and mounts Original vs. Processed comparison views.',
  },
  {
    id: 'img-selection-engine',
    name: 'Precision Selection & Masking Engine',
    domain: 'image',
    category: 'Selection',
    targetPhase: 'Phase 2',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Brush, lasso, and edge-aware subject masking interfaces for localized restoration regions.',
  },
  {
    id: 'img-detection-engine',
    name: 'Artifact & Defect Detection Engine',
    domain: 'image',
    category: 'Detection',
    targetPhase: 'Phase 2',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Automated analysis of film scratches, dust specks, compression blocks, and sensor noise.',
  },
  {
    id: 'img-restoration-engine',
    name: 'Image Restoration & Recovery Engine',
    domain: 'image',
    category: 'Restoration',
    targetPhase: 'Phase 2',
    status: 'planned',
    executionMode: 'Local WebAssembly / WebGPU (Planned)',
    summary: 'Non-destructive denoising, deblurring, scratch inpainting, and tone recovery outputting to the Processed buffer.',
  },
] as const;
