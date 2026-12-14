import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMaskImageData } from './maskExport';
import type { SelectionMask } from './selectionEngine';

describe('createMaskImageData', () => {
  it('converts mask values into grayscale RGBA pixels', () => {
    const mask: SelectionMask = {
      width: 3,
      height: 1,
      data: new Uint8Array([0, 128, 255]),
    };

    const result = createMaskImageData(mask);

    assert.deepEqual(Array.from(result), [
      0, 0, 0, 255,
      128, 128, 128, 255,
      255, 255, 255, 255,
    ]);
  });

  it('preserves the original mask dimensions and values', () => {
    const mask: SelectionMask = {
      width: 2,
      height: 2,
      data: new Uint8Array([0, 64, 192, 255]),
    };

    const original = Array.from(mask.data);
    const result = createMaskImageData(mask);

    assert.equal(result.length, 16);
    assert.deepEqual(Array.from(mask.data), original);
  });

  it('keeps every exported pixel fully opaque', () => {
    const mask: SelectionMask = {
      width: 2,
      height: 1,
      data: new Uint8Array([50, 200]),
    };

    const result = createMaskImageData(mask);

    assert.equal(result[3], 255);
    assert.equal(result[7], 255);
  });

  it('rejects invalid mask dimensions', () => {
    const mask = {
      width: 0,
      height: 1,
      data: new Uint8Array([255]),
    } as SelectionMask;

    assert.throws(
      () => createMaskImageData(mask),
      /Invalid selection mask/,
    );
  });

  it('rejects mismatched mask data length', () => {
    const mask: SelectionMask = {
      width: 2,
      height: 2,
      data: new Uint8Array([255]),
    };

    assert.throws(
      () => createMaskImageData(mask),
      /Invalid selection mask/,
    );
  });
});