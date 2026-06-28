import type { CaptureData } from '@/types';

/** Longest side we feed to OCR. Larger images are downscaled for speed/memory. */
export const MAX_OCR_DIMENSION = 2200;

export class ImageError extends Error {}

/**
 * Decode arbitrary image data into a (possibly downscaled) canvas. Using
 * createImageBitmap keeps decoding off the main thread and supports the common
 * web formats (png, jpeg, webp, gif, bmp). Throws ImageError on bad data.
 */
export async function blobToCanvas(
  blob: Blob,
  maxDim = MAX_OCR_DIMENSION,
): Promise<HTMLCanvasElement> {
  if (!blob || blob.size === 0) {
    throw new ImageError('The image appears to be empty.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new ImageError(
      'This image could not be read. It may be corrupted or an unsupported format.',
    );
  }

  try {
    return drawScaled(bitmap, bitmap.width, bitmap.height, maxDim);
  } finally {
    bitmap.close();
  }
}

/**
 * Fetch an image URL to a Blob. Runs from the extension page, which can read
 * cross-origin responses for hosts in the manifest's permissions. Throws on
 * network failure, non-image responses, or blob:/restricted URLs.
 */
export async function fetchImageBlob(url: string): Promise<Blob> {
  if (!url) throw new ImageError('No image URL was provided.');

  let response: Response;
  try {
    response = await fetch(url, { cache: 'force-cache' });
  } catch {
    throw new ImageError('cross-origin'); // signal: try the capture fallback
  }

  if (!response.ok) {
    throw new ImageError('cross-origin');
  }

  const blob = await response.blob();
  if (blob.type && !blob.type.startsWith('image/')) {
    // Some hosts return octet-stream for images; allow if it decodes later.
    if (blob.type !== 'application/octet-stream') {
      throw new ImageError('That link does not point to an image.');
    }
  }
  return blob;
}

/**
 * Crop a full-viewport screenshot down to the target image's rect and return a
 * downscaled canvas. Used when the image URL itself can't be fetched.
 */
export async function captureToCanvas(
  capture: CaptureData,
  maxDim = MAX_OCR_DIMENSION,
): Promise<HTMLCanvasElement> {
  const img = await loadImage(capture.dataUrl);
  const dpr = capture.devicePixelRatio || 1;

  const sx = Math.max(0, capture.rect.x * dpr);
  const sy = Math.max(0, capture.rect.y * dpr);
  const sw = Math.max(1, capture.rect.width * dpr);
  const sh = Math.max(1, capture.rect.height * dpr);

  const cropped = document.createElement('canvas');
  cropped.width = Math.round(sw);
  cropped.height = Math.round(sh);
  const ctx = cropped.getContext('2d');
  if (!ctx) throw new ImageError('Could not process the captured image.');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cropped.width, cropped.height);

  return drawScaled(cropped, cropped.width, cropped.height, maxDim);
}

/** Draw a source onto a canvas, scaled so its longest side <= maxDim. */
function drawScaled(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxDim: number,
): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageError('Could not process this image.');
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}

/** Promise wrapper around HTMLImageElement loading. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new ImageError('The captured image could not be loaded.'));
    img.src = src;
  });
}
