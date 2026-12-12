import { createTrackedObjectUrl, revokeTrackedObjectUrl } from '../core/privacy';
import type { ProcessingStage, StudioError } from '../core/types';
import { validateVideoFile } from '../core/validation';
import type { VideoAssetState } from './contracts';

export interface VideoLoadProgress {
  stage: ProcessingStage;
  progress: number;
  message: string;
}

function inspectVideoMetadata(
  url: string
): Promise<{ width: number; height: number; durationSeconds: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
    };

    video.onloadedmetadata = () => {
      const result = {
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        durationSeconds: Number.isFinite(video.duration) ? video.duration : 0,
      };
      cleanup();
      resolve(result);
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Unsupported video codec or unreadable stream metadata.'));
    };

    video.src = url;
  });
}

function waitFrame(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function loadLocalVideoFile(
  file: File,
  onProgress: (update: VideoLoadProgress) => void
): Promise<{ asset: VideoAssetState | null; error: StudioError | null }> {
  onProgress({ stage: 'validating', progress: 20, message: `Validating video container "${file.name}"...` });
  const validation = validateVideoFile(file);
  if (!validation.valid) {
    return { asset: null, error: validation.error };
  }

  await waitFrame(90);
  onProgress({ stage: 'decoding', progress: 55, message: 'Inspecting local video stream metadata...' });

  const objectUrl = createTrackedObjectUrl(file);
  try {
    const { width, height, durationSeconds } = await inspectVideoMetadata(objectUrl);
    await waitFrame(80);
    onProgress({ stage: 'staging', progress: 88, message: 'Mounting Original monitor & timeline...' });
    await waitFrame(60);

    const asset: VideoAssetState = {
      id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      mimeType: file.type || 'video/unknown',
      sizeBytes: file.size,
      width,
      height,
      durationSeconds,
      objectUrl,
      loadedAt: new Date().toISOString(),
      isSample: false,
    };

    onProgress({ stage: 'ready', progress: 100, message: 'Video stream staged locally.' });
    return { asset, error: null };
  } catch {
    revokeTrackedObjectUrl(objectUrl);
    return {
      asset: null,
      error: {
        code: 'DECODE_FAILED',
        title: 'Video stream could not be decoded',
        message: `Your browser could not read the video track inside "${file.name}".`,
        guidance:
          'Stage 1 uses native browser decoders (H.264 MP4 or VP9/AV1 WebM). Try an MP4 or WebM clip; full WebAssembly demuxing is planned for Phase 3.',
        domain: 'video',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
