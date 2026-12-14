export interface SelectionPoint {
  x: number;
  y: number;
}

export interface RectangleSelection {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectionMask {
  width: number;
  height: number;
  data: Uint8Array;
}

function validateDimensions(width: number, height: number): void {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError('Image dimensions must be positive integers.');
  }

  if (!Number.isSafeInteger(width * height)) {
    throw new RangeError('Image dimensions exceed the supported pixel count.');
  }
}

function validatePoint(
  point: SelectionPoint,
  width: number,
  height: number,
): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError('Selection coordinates must be finite numbers.');
  }

  if (point.x < 0 || point.y < 0 || point.x > width || point.y > height) {
    throw new RangeError('Selection coordinates must remain within image bounds.');
  }
}

function createEmptyMask(width: number, height: number): SelectionMask {
  validateDimensions(width, height);

  return {
    width,
    height,
    data: new Uint8Array(width * height),
  };
}

function markPixel(mask: SelectionMask, x: number, y: number): void {
  if (x >= 0 && y >= 0 && x < mask.width && y < mask.height) {
    mask.data[y * mask.width + x] = 255;
  }
}

export function createRectangleMask(
  width: number,
  height: number,
  rectangle: RectangleSelection,
): SelectionMask {
  const mask = createEmptyMask(width, height);

  const values = [
    rectangle.x,
    rectangle.y,
    rectangle.width,
    rectangle.height,
  ];

  if (!values.every(Number.isFinite)) {
    throw new RangeError('Rectangle values must be finite numbers.');
  }

  if (
    rectangle.x < 0 ||
    rectangle.y < 0 ||
    rectangle.width <= 0 ||
    rectangle.height <= 0 ||
    rectangle.x + rectangle.width > width ||
    rectangle.y + rectangle.height > height
  ) {
    throw new RangeError('Rectangle must have positive dimensions within image bounds.');
  }

  const left = Math.floor(rectangle.x);
  const top = Math.floor(rectangle.y);
  const right = Math.ceil(rectangle.x + rectangle.width);
  const bottom = Math.ceil(rectangle.y + rectangle.height);

  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      markPixel(mask, x, y);
    }
  }

  return mask;
}

export function createBrushMask(
  width: number,
  height: number,
  points: readonly SelectionPoint[],
  radius: number,
): SelectionMask {
  const mask = createEmptyMask(width, height);

  if (!Number.isFinite(radius) || radius <= 0) {
    throw new RangeError('Brush radius must be a positive finite number.');
  }

  if (points.length === 0) {
    throw new RangeError('A brush stroke must contain at least one point.');
  }

  for (const point of points) {
    validatePoint(point, width, height);
  }

  const paintDisk = (point: SelectionPoint): void => {
    const minX = Math.max(0, Math.floor(point.x - radius));
    const maxX = Math.min(width - 1, Math.ceil(point.x + radius));
    const minY = Math.max(0, Math.floor(point.y - radius));
    const maxY = Math.min(height - 1, Math.ceil(point.y + radius));
    const radiusSquared = radius * radius;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = x + 0.5 - point.x;
        const dy = y + 0.5 - point.y;

        if (dx * dx + dy * dy <= radiusSquared) {
          markPixel(mask, x, y);
        }
      }
    }
  };

  paintDisk(points[0]);

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const steps = Math.max(1, Math.ceil(distance / Math.max(radius * 0.5, 0.5)));

    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;

      paintDisk({
        x: start.x + (end.x - start.x) * progress,
        y: start.y + (end.y - start.y) * progress,
      });
    }
  }

  return mask;
}

export function paintBrushSegment(
  mask: SelectionMask,
  start: SelectionPoint,
  end: SelectionPoint,
  radius: number,
): void {
  validateDimensions(mask.width, mask.height);

  if (mask.data.length !== mask.width * mask.height) {
    throw new RangeError('Brush mask data does not match its dimensions.');
  }

  if (!Number.isFinite(radius) || radius <= 0) {
    throw new RangeError('Brush radius must be a positive finite number.');
  }

  validatePoint(start, mask.width, mask.height);
  validatePoint(end, mask.width, mask.height);

  const paintDisk = (point: SelectionPoint): void => {
    const minX = Math.max(0, Math.floor(point.x - radius));
    const maxX = Math.min(mask.width - 1, Math.ceil(point.x + radius));
    const minY = Math.max(0, Math.floor(point.y - radius));
    const maxY = Math.min(mask.height - 1, Math.ceil(point.y + radius));
    const radiusSquared = radius * radius;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = x + 0.5 - point.x;
        const dy = y + 0.5 - point.y;

        if (dx * dx + dy * dy <= radiusSquared) {
          markPixel(mask, x, y);
        }
      }
    }
  };

  paintDisk(start);

  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.max(
    1,
    Math.ceil(distance / Math.max(radius * 0.5, 0.5)),
  );

  for (let step = 1; step <= steps; step += 1) {
    const progress = step / steps;

    paintDisk({
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    });
  }
}

function isPointInsidePolygon(
  x: number,
  y: number,
  points: readonly SelectionPoint[],
): boolean {
  let inside = false;

  for (
    let current = 0, previous = points.length - 1;
    current < points.length;
    previous = current++
  ) {
    const a = points[current];
    const b = points[previous];

    const intersects =
      (a.y > y) !== (b.y > y) &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

export function createPolygonMask(
  width: number,
  height: number,
  points: readonly SelectionPoint[],
): SelectionMask {
  const mask = createEmptyMask(width, height);

  if (points.length < 3) {
    throw new RangeError('A polygon selection requires at least three points.');
  }

  for (const point of points) {
    validatePoint(point, width, height);
  }

  const minX = Math.max(0, Math.floor(Math.min(...points.map((point) => point.x))));
  const maxX = Math.min(width - 1, Math.ceil(Math.max(...points.map((point) => point.x))));
  const minY = Math.max(0, Math.floor(Math.min(...points.map((point) => point.y))));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...points.map((point) => point.y))));

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (isPointInsidePolygon(x + 0.5, y + 0.5, points)) {
        markPixel(mask, x, y);
      }
    }
  }

  return mask;
}
export function featherSelectionMask(
  mask: SelectionMask,
  radius: number,
): SelectionMask {
  validateDimensions(mask.width, mask.height);

  if (mask.data.length !== mask.width * mask.height) {
    throw new RangeError('Selection mask data does not match its dimensions.');
  }

  if (!Number.isFinite(radius) || radius < 0 || radius > 256) {
    throw new RangeError('Feather radius must be between 0 and 256 pixels.');
  }

  const blurRadius = Math.ceil(radius);

  if (blurRadius === 0) {
    return {
      width: mask.width,
      height: mask.height,
      data: new Uint8Array(mask.data),
    };
  }

  const windowSize = blurRadius * 2 + 1;

  const blurPass = (
    source: Uint8Array,
    horizontal: boolean,
  ): Uint8Array => {
    const output = new Uint8Array(source.length);
    const lineCount = horizontal ? mask.height : mask.width;
    const lineLength = horizontal ? mask.width : mask.height;

    for (let line = 0; line < lineCount; line += 1) {
      let sum = 0;

      for (let offset = -blurRadius; offset <= blurRadius; offset += 1) {
        const position = Math.max(
          0,
          Math.min(lineLength - 1, offset),
        );

        const index = horizontal
          ? line * mask.width + position
          : position * mask.width + line;

        sum += source[index];
      }

      for (let position = 0; position < lineLength; position += 1) {
        const index = horizontal
          ? line * mask.width + position
          : position * mask.width + line;

        output[index] = Math.round(sum / windowSize);

        const outgoingPosition = Math.max(
          0,
          Math.min(lineLength - 1, position - blurRadius),
        );

        const incomingPosition = Math.max(
          0,
          Math.min(lineLength - 1, position + blurRadius + 1),
        );

        const outgoingIndex = horizontal
          ? line * mask.width + outgoingPosition
          : outgoingPosition * mask.width + line;

        const incomingIndex = horizontal
          ? line * mask.width + incomingPosition
          : incomingPosition * mask.width + line;

        sum += source[incomingIndex] - source[outgoingIndex];
      }
    }

    return output;
  };

  const horizontalResult = blurPass(mask.data, true);
  const featheredData = blurPass(horizontalResult, false);

  return {
    width: mask.width,
    height: mask.height,
    data: featheredData,
  };
}