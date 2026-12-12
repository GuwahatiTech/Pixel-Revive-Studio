import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStudioAssetUrl } from './assets';
import {
  createTrackedObjectUrl,
  getTrackedObjectUrlCount,
  inspectLocalCapabilities,
  revokeAllTrackedObjectUrls,
  revokeTrackedObjectUrl,
} from './privacy';

test('inspectLocalCapabilities never claims network upload prevention is verified', () => {
  const caps = inspectLocalCapabilities();
  assert.equal(caps.networkIsolationVerified, false);
  assert.equal(typeof caps.objectUrlApiAvailable, 'boolean');
  assert.equal(typeof caps.activeObjectUrlCount, 'number');
});

test('Object URL lifecycle tracks, replaces, revokes once, and purges cleanly', () => {
  revokeAllTrackedObjectUrls();
  assert.equal(getTrackedObjectUrlCount(), 0);

  const blobA = new Blob(['image-a'], { type: 'image/png' });
  const blobB = new Blob(['video-b'], { type: 'video/mp4' });

  const urlA = createTrackedObjectUrl(blobA);
  const urlB = createTrackedObjectUrl(blobB);
  assert.equal(getTrackedObjectUrlCount(), 2);

  // Revoking one URL decrements active count and returns true only on first revoke
  assert.equal(revokeTrackedObjectUrl(urlA), true);
  assert.equal(revokeTrackedObjectUrl(urlA), false);
  assert.equal(getTrackedObjectUrlCount(), 1);

  // Purging releases remaining tracked URLs
  const purged = revokeAllTrackedObjectUrls();
  assert.equal(purged, 1);
  assert.equal(getTrackedObjectUrlCount(), 0);
  assert.equal(revokeTrackedObjectUrl(urlB), false);
});

test('resolveStudioAssetUrl handles default root and custom sub-path Vite base URLs', () => {
  assert.equal(
    resolveStudioAssetUrl('src/assets/images/sample.jpg', '/'),
    '/src/assets/images/sample.jpg'
  );
  assert.equal(
    resolveStudioAssetUrl('/src/assets/images/sample.jpg', '/pixelrevive'),
    '/pixelrevive/src/assets/images/sample.jpg'
  );
  assert.equal(
    resolveStudioAssetUrl('src/assets/images/sample.jpg', './'),
    './src/assets/images/sample.jpg'
  );
});
