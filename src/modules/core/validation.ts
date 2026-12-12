import type { MediaDomain, StudioError } from './types';

export const IMAGE_ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/bmp',
  'image/tiff',
] as const;

export const IMAGE_ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tif', '.tiff'] as const;

export const VIDEO_ALLOWED_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
] as const;

export const VIDEO_ALLOWED_EXTENSIONS = ['.mp4', '.webm', '.mov', '.mkv'] as const;

export const MAX_IMAGE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB local browser buffer limit
export const MAX_VIDEO_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB local browser buffer limit

export interface FileLike {
  name: string;
  size: number;
  type: string;
}

export interface ValidationResult {
  valid: boolean;
  error: StudioError | null;
}

function getLowercaseExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex === -1 || dotIndex === filename.length - 1) {
    return '';
  }
  return filename.slice(dotIndex).toLowerCase();
}

function buildValidationError(
  domain: MediaDomain,
  code: StudioError['code'],
  title: string,
  message: string,
  guidance: string
): StudioError {
  return {
    code,
    title,
    message,
    guidance,
    domain,
    timestamp: new Date().toISOString(),
  };
}

export function validateImageFile(file: FileLike): ValidationResult {
  if (!file || file.size <= 0) {
    return {
      valid: false,
      error: buildValidationError(
        'image',
        'EMPTY_FILE',
        'Image file appears to be empty',
        `The selected file "${file?.name ?? 'Untitled'}" contains 0 bytes and cannot be decoded.`,
        'Verify the file on your device and select a valid PNG, JPEG, WebP, BMP, or TIFF image.'
      ),
    };
  }

  const ext = getLowercaseExtension(file.name);
  const mimeAllowed = (IMAGE_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase());
  const extAllowed = (IMAGE_ALLOWED_EXTENSIONS as readonly string[]).includes(ext);

  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: buildValidationError(
        'image',
        'UNSUPPORTED_FORMAT',
        'Unsupported image format',
        `"${file.name}" (${file.type || ext || 'unknown type'}) is not supported in the Image Restoration workspace.`,
        'Choose a PNG, JPEG, WebP, BMP, or TIFF file. For video clips, switch to the Video Restoration workspace.'
      ),
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: buildValidationError(
        'image',
        'FILE_TOO_LARGE',
        'Image exceeds local memory limit',
        `"${file.name}" is ${formatFileSize(file.size)}, which exceeds the 50 MB Stage 1 browser staging limit.`,
        'Use a smaller image file or downscale the source copy before loading it into the local viewport.'
      ),
    };
  }

  return { valid: true, error: null };
}

export function validateVideoFile(file: FileLike): ValidationResult {
  if (!file || file.size <= 0) {
    return {
      valid: false,
      error: buildValidationError(
        'video',
        'EMPTY_FILE',
        'Video file appears to be empty',
        `The selected file "${file?.name ?? 'Untitled'}" contains 0 bytes and cannot be inspected.`,
        'Verify the source clip on your device and select a valid MP4, WebM, MOV, or MKV video.'
      ),
    };
  }

  const ext = getLowercaseExtension(file.name);
  const mimeAllowed = (VIDEO_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase());
  const extAllowed = (VIDEO_ALLOWED_EXTENSIONS as readonly string[]).includes(ext);

  if (!mimeAllowed && !extAllowed) {
    return {
      valid: false,
      error: buildValidationError(
        'video',
        'UNSUPPORTED_FORMAT',
        'Unsupported video container',
        `"${file.name}" (${file.type || ext || 'unknown type'}) is not supported in the Video Restoration workspace.`,
        'Select an MP4, WebM, MOV, or MKV clip. For still photographs, switch to the Image Restoration workspace.'
      ),
    };
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: buildValidationError(
        'video',
        'FILE_TOO_LARGE',
        'Video exceeds local staging limit',
        `"${file.name}" is ${formatFileSize(file.size)}, which exceeds the 500 MB Stage 1 local browser cap.`,
        'Trim the clip to a shorter segment before staging it in the browser preview.'
      ),
    };
  }

  return { valid: true, error: null };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDimensions(width: number, height: number): string {
  if (!width || !height) return 'Unknown';
  return `${Math.round(width)} × ${Math.round(height)} px`;
}

export function formatMegapixels(width: number, height: number): string {
  if (!width || !height) return '0.0 MP';
  return `${((width * height) / 1_000_000).toFixed(2)} MP`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x || 1;
}

export function formatAspectRatio(width: number, height: number): string {
  if (!width || !height) return '—';
  const divisor = gcd(width, height);
  const rx = Math.round(width / divisor);
  const ry = Math.round(height / divisor);
  if (rx > 32 || ry > 32) {
    return `${(width / height).toFixed(2)}:1`;
  }
  return `${rx}:${ry}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds - Math.floor(seconds)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function clampSplitPosition(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(95, Math.max(5, Math.round(value)));
}
