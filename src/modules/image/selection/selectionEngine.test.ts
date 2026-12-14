import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRectangleMask,
  createBrushMask,
  createPolygonMask,
  paintBrushSegment,
  featherSelectionMask,
} from './selectionEngine';
test('rectangle selection creates a mask at original image resolution', () => {
  const mask = createRectangleMask(10, 8, {
    x: 2,
    y: 1,
    width: 4,
    height: 3,
  });

  assert.equal(mask.width, 10);
  assert.equal(mask.height, 8);
  assert.equal(mask.data.length, 80);
  assert.equal(mask.data[1 * 10 + 2], 255);
  assert.equal(mask.data[3 * 10 + 5], 255);
  assert.equal(mask.data[0], 0);
  assert.equal(mask.data[1 * 10 + 6], 0);
});

test('rectangle selection supports fractional coordinates', () => {
  const mask = createRectangleMask(6, 6, {
    x: 1.5,
    y: 1.5,
    width: 2,
    height: 2,
  });

  assert.equal(mask.data[1 * 6 + 1], 255);
  assert.equal(mask.data[2 * 6 + 2], 255);
  assert.equal(mask.data[3 * 6 + 3], 255);
});

test('rectangle selection rejects invalid dimensions and out-of-bounds areas', () => {
  assert.throws(
    () => createRectangleMask(10, 10, { x: 0, y: 0, width: 0, height: 2 }),
    RangeError,
  );

  assert.throws(
    () => createRectangleMask(10, 10, { x: 8, y: 8, width: 4, height: 4 }),
    RangeError,
  );

  assert.throws(() => createRectangleMask(0, 10, {
    x: 0, y: 0, width: 1, height: 1,
  }), RangeError);
});

test('brush selection paints a circular region', () => {
  const mask = createBrushMask(12, 12, [{ x: 5.5, y: 5.5 }], 2);

  assert.equal(mask.data[5 * 12 + 5], 255);
  assert.equal(mask.data[5 * 12 + 6], 255);
  assert.equal(mask.data[0], 0);
});

test('brush selection connects stroke points without gaps', () => {
  const mask = createBrushMask(
    20,
    10,
    [{ x: 2, y: 5 }, { x: 17, y: 5 }],
    1.5,
  );

  assert.equal(mask.data[5 * 20 + 2], 255);
  assert.equal(mask.data[5 * 20 + 9], 255);
  assert.equal(mask.data[5 * 20 + 17], 255);
});

test('brush selection clips painted pixels to image boundaries', () => {
  const mask = createBrushMask(5, 5, [{ x: 0, y: 0 }], 2);

  assert.equal(mask.data.length, 25);
  assert.equal(mask.data[0], 255);
  assert.equal(mask.data[24], 0);
});

test('brush selection rejects invalid radius and coordinates', () => {
  assert.throws(
    () => createBrushMask(10, 10, [{ x: 5, y: 5 }], 0),
    RangeError,
  );

  assert.throws(
    () => createBrushMask(10, 10, [{ x: 11, y: 5 }], 2),
    RangeError,
  );

  assert.throws(
    () => createBrushMask(10, 10, [], 2),
    RangeError,
  );
});

test('polygon selection fills a rectangular polygon', () => {
  const mask = createPolygonMask(10, 10, [
    { x: 2, y: 2 },
    { x: 7, y: 2 },
    { x: 7, y: 7 },
    { x: 2, y: 7 },
  ]);

  assert.equal(mask.data[3 * 10 + 3], 255);
  assert.equal(mask.data[5 * 10 + 5], 255);
  assert.equal(mask.data[0], 0);
  assert.equal(mask.data[8 * 10 + 8], 0);
});

test('polygon selection rejects fewer than three points and invalid coordinates', () => {
  assert.throws(
    () => createPolygonMask(10, 10, [{ x: 1, y: 1 }, { x: 5, y: 5 }]),
    RangeError,
  );

  assert.throws(
    () => createPolygonMask(10, 10, [
      { x: 1, y: 1 },
      { x: 5, y: 1 },
      { x: 12, y: 5 },
    ]),
    RangeError,
  );
});

test('all selection masks use only 0 and 255 values', () => {
  const masks = [
    createRectangleMask(8, 8, { x: 1, y: 1, width: 3, height: 3 }),
    createBrushMask(8, 8, [{ x: 4, y: 4 }], 2),
    createPolygonMask(8, 8, [
      { x: 1, y: 1 },
      { x: 6, y: 1 },
      { x: 4, y: 6 },
    ]),
  ];

  for (const mask of masks) {
    for (const value of mask.data) {
      assert.ok(value === 0 || value === 255);
    }
  }
});

test('incremental brush painting matches the existing brush engine', () => {
  const points = [
    { x: 2, y: 3 },
    { x: 8, y: 4 },
    { x: 15, y: 7 },
  ];

  const expected = createBrushMask(20, 12, points, 2);
  const actual = {
    width: 20,
    height: 12,
    data: new Uint8Array(20 * 12),
  };

  paintBrushSegment(actual, points[0], points[0], 2);

  for (let index = 1; index < points.length; index += 1) {
    paintBrushSegment(actual, points[index - 1], points[index], 2);
  }

  assert.deepEqual(actual.data, expected.data);
});

test('incremental brush painting preserves existing selections', () => {
  const mask = createRectangleMask(10, 10, {
    x: 1,
    y: 1,
    width: 2,
    height: 2,
  });

  paintBrushSegment(mask, { x: 7, y: 7 }, { x: 7, y: 7 }, 1.5);

  assert.equal(mask.data[1 * 10 + 1], 255);
  assert.equal(mask.data[7 * 10 + 7], 255);
  assert.equal(mask.data[0], 0);
});

test('incremental brush painting clips pixels to image boundaries', () => {
  const mask = {
    width: 5,
    height: 5,
    data: new Uint8Array(25),
  };

  paintBrushSegment(mask, { x: 0, y: 0 }, { x: 1, y: 1 }, 2);

  assert.equal(mask.data[0], 255);
  assert.equal(mask.data.length, 25);
  assert.equal(mask.data[24], 0);
});

test('incremental brush painting rejects invalid masks and inputs', () => {
  const mask = {
    width: 5,
    height: 5,
    data: new Uint8Array(10),
  };

  assert.throws(
    () => paintBrushSegment(mask, { x: 1, y: 1 }, { x: 2, y: 2 }, 2),
    RangeError,
  );

  const validMask = {
    width: 5,
    height: 5,
    data: new Uint8Array(25),
  };

  assert.throws(
    () => paintBrushSegment(validMask, { x: 1, y: 1 }, { x: 2, y: 2 }, 0),
    RangeError,
  );

  assert.throws(
    () => paintBrushSegment(validMask, { x: 1, y: 1 }, { x: 6, y: 2 }, 2),
    RangeError,
  );
});

test('feathering preserves dimensions and original mask', () => {
  const original = createRectangleMask(20, 20, {
    x: 5,
    y: 5,
    width: 10,
    height: 10,
  });

  const originalData = new Uint8Array(original.data);
  const feathered = featherSelectionMask(original, 2);

  assert.equal(feathered.width, 20);
  assert.equal(feathered.height, 20);
  assert.deepEqual(original.data, originalData);
  assert.notEqual(feathered.data, original.data);
});

test('zero feather radius preserves mask values', () => {
  const original = createRectangleMask(10, 10, {
    x: 2,
    y: 2,
    width: 5,
    height: 5,
  });

  const feathered = featherSelectionMask(original, 0);

  assert.deepEqual(feathered.data, original.data);
});

test('feathering creates intermediate grayscale edge values', () => {
  const original = createRectangleMask(20, 20, {
    x: 5,
    y: 5,
    width: 10,
    height: 10,
  });

  const feathered = featherSelectionMask(original, 2);

  assert.ok(
    Array.from(feathered.data).some(
      (value) => value > 0 && value < 255,
    ),
  );
});

test('feathering rejects invalid radius and mask data', () => {
  const mask = createRectangleMask(10, 10, {
    x: 2,
    y: 2,
    width: 5,
    height: 5,
  });

  assert.throws(() => featherSelectionMask(mask, -1), RangeError);
  assert.throws(() => featherSelectionMask(mask, 257), RangeError);
  assert.throws(() => featherSelectionMask(mask, NaN), RangeError);

  assert.throws(
    () => featherSelectionMask({
      width: 10,
      height: 10,
      data: new Uint8Array(20),
    }, 2),
    RangeError,
  );
});