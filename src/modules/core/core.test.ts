import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSplitPosition,
  formatAspectRatio,
  formatDimensions,
  formatDuration,
  formatFileSize,
  formatMegapixels,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  validateImageFile,
  validateVideoFile,
} from './validation';
import { createEngineNotImplementedError, createIdleJob, transitionJobState } from './pipeline';

test('validateImageFile accepts valid PNG and JPEG files', () => {
  const png = validateImageFile({ name: 'portrait.png', size: 1024 * 400, type: 'image/png' });
  assert.equal(png.valid, true);
  assert.equal(png.error, null);

  const jpg = validateImageFile({ name: 'archive.JPG', size: 2048, type: '' });
  assert.equal(jpg.valid, true);
  assert.equal(jpg.error, null);
});

test('validateImageFile rejects unsupported format, empty files, and oversized files', () => {
  const badExt = validateImageFile({ name: 'notes.pdf', size: 1500, type: 'application/pdf' });
  assert.equal(badExt.valid, false);
  assert.equal(badExt.error?.code, 'UNSUPPORTED_FORMAT');

  const empty = validateImageFile({ name: 'blank.png', size: 0, type: 'image/png' });
  assert.equal(empty.valid, false);
  assert.equal(empty.error?.code, 'EMPTY_FILE');

  const huge = validateImageFile({
    name: 'massive.tiff',
    size: MAX_IMAGE_SIZE_BYTES + 1,
    type: 'image/tiff',
  });
  assert.equal(huge.valid, false);
  assert.equal(huge.error?.code, 'FILE_TOO_LARGE');
});

test('validateVideoFile accepts MP4/WebM and rejects images or oversized videos', () => {
  const mp4 = validateVideoFile({ name: 'reel.mp4', size: 1024 * 1024 * 12, type: 'video/mp4' });
  assert.equal(mp4.valid, true);

  const wrongType = validateVideoFile({ name: 'photo.jpg', size: 50000, type: 'image/jpeg' });
  assert.equal(wrongType.valid, false);
  assert.equal(wrongType.error?.code, 'UNSUPPORTED_FORMAT');

  const tooBig = validateVideoFile({
    name: 'master.mov',
    size: MAX_VIDEO_SIZE_BYTES + 10,
    type: 'video/quicktime',
  });
  assert.equal(tooBig.valid, false);
  assert.equal(tooBig.error?.code, 'FILE_TOO_LARGE');
});

test('formatting and clamping helpers behave deterministically', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.00 MB');
  assert.equal(formatDimensions(1920, 1080), '1920 × 1080 px');
  assert.equal(formatMegapixels(1920, 1080), '2.07 MP');
  assert.equal(formatAspectRatio(1920, 1080), '16:9');
  assert.equal(formatDuration(75.4), '01:15.4');
  assert.equal(clampSplitPosition(-10), 5);
  assert.equal(clampSplitPosition(120), 95);
  assert.equal(clampSplitPosition(48.6), 49);
});

test('pipeline job state transitions and honest unimplemented engine error', () => {
  const idle = createIdleJob();
  assert.equal(idle.stage, 'idle');
  assert.equal(idle.progress, 0);

  const staging = transitionJobState('staging', 65, 'Staging local buffer');
  assert.equal(staging.stage, 'staging');
  assert.equal(staging.progress, 65);
  assert.equal(staging.error, null);

  const err = createEngineNotImplementedError('image', 'Neural Denoise Engine', 'Phase 2');
  assert.equal(err.code, 'ENGINE_NOT_IMPLEMENTED');
  assert.equal(err.domain, 'image');
  assert.match(err.message, /Stage 1/);

  const errState = transitionJobState('error', 100, 'Engine unavailable', err);
  assert.equal(errState.stage, 'error');
  assert.equal(errState.error?.code, 'ENGINE_NOT_IMPLEMENTED');
});
