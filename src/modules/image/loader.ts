import { createTrackedObjectUrl, revokeTrackedObjectUrl } from '../core/privacy';
import type { ProcessingStage, StudioError } from '../core/types';
import { validateImageFile } from '../core/validation';
import { SAMPLE_IMAGE_ASSET, type ImageAssetState } from './contracts';

export interface ImageLoadProgress {
  stage: ProcessingStage;
  progress: number;
  message: string;
}

function decodeImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error('The browser could not decode this image buffer.'));
    };
    img.src = url;
  });
}

function waitFrame(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function loadLocalImageFile(
  file: File,
  onProgress: (update: ImageLoadProgress) => void
): Promise<{ asset: ImageAssetState | null; error: StudioError | null }> {
  onProgress({ stage: 'validating', progress: 20, message: `Validating "${file.name}" locally...` });
  const validation = validateImageFile(file);
  if (!validation.valid) {
    return { asset: null, error: validation.error };
  }

  await waitFrame(90);
  onProgress({ stage: 'decoding', progress: 55, message: 'Decoding local pixel buffer in browser memory...' });

  const objectUrl = createTrackedObjectUrl(file);
  try {
    const { width, height } = await decodeImageDimensions(objectUrl);
    await waitFrame(90);
    onProgress({ stage: 'staging', progress: 88, message: 'Staging Original viewport & metadata...' });
    await waitFrame(70);

    const asset: ImageAssetState = {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mimeType: file.type || 'image/unknown',
      sizeBytes: file.size,
      width,
      height,
      objectUrl,
      loadedAt: new Date().toISOString(),
      isSample: false,
    };

    onProgress({ stage: 'ready', progress: 100, message: 'Image staged locally for inspection.' });
    return { asset, error: null };
  } catch {
    revokeTrackedObjectUrl(objectUrl);
    return {
      asset: null,
      error: {
        code: 'DECODE_FAILED',
        title: 'Image decoding failed',
        message: `"${file.name}" could not be decoded by the local browser graphics engine.`,
        guidance: 'Confirm the file is not corrupted or saved in an unsupported color profile, then try another image.',
        domain: 'image',
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export async function loadSampleImageAsset(
  onProgress: (update: ImageLoadProgress) => void
): Promise<{ asset: ImageAssetState | null; error: StudioError | null }> {
  onProgress({ stage: 'validating', progress: 25, message: 'Loading bundled local sample photograph...' });
  let objectUrl: string | null = null;
  try {
    const response = await fetch(SAMPLE_IMAGE_ASSET.url);
    if (!response.ok) {
      throw new Error('Sample asset unavailable');
    }
    const blob = await response.blob();
    onProgress({ stage: 'decoding', progress: 60, message: 'Decoding sample dimensions locally...' });
    objectUrl = createTrackedObjectUrl(blob);
    const { width, height } = await decodeImageDimensions(objectUrl);

    onProgress({ stage: 'staging', progress: 90, message: 'Mounting Original & Processed comparison stage...' });
    await waitFrame(80);

    const asset: ImageAssetState = {
      id: `sample-img-${Date.now()}`,
      name: SAMPLE_IMAGE_ASSET.name,
      mimeType: blob.type || SAMPLE_IMAGE_ASSET.mimeType,
      sizeBytes: blob.size,
      width,
      height,
      objectUrl,
      loadedAt: new Date().toISOString(),
      isSample: true,
    };

    onProgress({ stage: 'ready', progress: 100, message: 'Sample photograph staged locally.' });
    return { asset, error: null };
  } catch {
    revokeTrackedObjectUrl(objectUrl);
    return {
      asset: null,
      error: {
        code: 'DECODE_FAILED',
        title: 'Sample photograph could not be loaded',
        message: 'The local sample asset failed to decode in the current browser session.',
        guidance: 'Drop any PNG, JPEG, or WebP file from your device into the drop area instead.',
        domain: 'image',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
