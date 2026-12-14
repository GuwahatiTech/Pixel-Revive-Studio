import type { SelectionMask } from './selectionEngine';

export function createMaskImageData(
  mask: SelectionMask,
): Uint8ClampedArray {
  if (
    !Number.isInteger(mask.width) ||
    !Number.isInteger(mask.height) ||
    mask.width <= 0 ||
    mask.height <= 0 ||
    mask.data.length !== mask.width * mask.height
  ) {
    throw new RangeError('Invalid selection mask dimensions or data.');
  }

  const imageData = new Uint8ClampedArray(mask.width * mask.height * 4);

  for (let index = 0; index < mask.data.length; index += 1) {
    const offset = index * 4;
    const value = mask.data[index];

    imageData[offset] = value;
    imageData[offset + 1] = value;
    imageData[offset + 2] = value;
    imageData[offset + 3] = 255;
  }

  return imageData;
}

export function exportSelectionMask(
  mask: SelectionMask,
): Promise<Blob> {
  if (typeof document === 'undefined') {
    return Promise.reject(
      new Error('PNG export requires a browser environment.'),
    );
  }

  let imageData: Uint8ClampedArray;

  try {
    imageData = createMaskImageData(mask);
  } catch (error) {
    return Promise.reject(error);
  }

  const canvas = document.createElement('canvas');
  canvas.width = mask.width;
  canvas.height = mask.height;

  const context = canvas.getContext('2d');

  if (!context) {
    return Promise.reject(
      new Error('Unable to create the mask export canvas.'),
    );
  }

  const pixels = context.createImageData(mask.width, mask.height);
  pixels.data.set(imageData);
  context.putImageData(pixels, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Unable to generate the PNG mask.'));
        return;
      }

      resolve(blob);
    }, 'image/png');
  });
}