import { createWorker, type Worker } from 'tesseract.js';

/**
 * Local, offline OCR via Tesseract.js. The WASM core, worker script, and the
 * English language model are all bundled in the extension (see public/tesseract)
 * and referenced through chrome.runtime.getURL — nothing is fetched from a CDN,
 * so recognition works with no network and sends no data anywhere.
 */

export class OcrError extends Error {}

/** Source types Tesseract can recognize directly. */
export type OcrInput = HTMLCanvasElement | Blob | string;

export interface OcrProgressEvent {
  /** 0–100 */
  percent: number;
  /** raw status from Tesseract, e.g. "recognizing text" */
  status: string;
}

const asset = (file: string): string =>
  chrome.runtime.getURL(`tesseract/${file}`);

let workerPromise: Promise<Worker> | null = null;

/**
 * Create (once) and reuse a Tesseract worker. Reuse means the language model is
 * parsed a single time per window, so repeated extractions are fast.
 */
async function getWorker(
  onProgress?: (e: OcrProgressEvent) => void,
): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = createWorker('eng', 1, {
      workerPath: asset('worker.min.js'),
      corePath: asset(''), // directory; Tesseract resolves the right core file
      langPath: asset(''),
      // MV3 CSP forbids blob: workers — load the worker from its real URL.
      workerBlobURL: false,
      logger: (m: { status?: string; progress?: number }) => {
        if (!onProgress) return;
        onProgress({
          percent: Math.round((m.progress ?? 0) * 100),
          status: m.status ?? '',
        });
      },
    }).catch((err: unknown) => {
      workerPromise = null;
      throw new OcrError(
        err instanceof Error
          ? `Could not start the OCR engine: ${err.message}`
          : 'Could not start the OCR engine.',
      );
    });
  }
  return workerPromise;
}

/**
 * Recognize text in an image. Reports progress via the callback and resolves
 * with the trimmed extracted text (may be an empty string if nothing is found).
 */
export async function recognize(
  input: OcrInput,
  onProgress?: (e: OcrProgressEvent) => void,
): Promise<string> {
  const worker = await getWorker(onProgress);
  try {
    const result = await worker.recognize(input);
    return (result.data.text ?? '').replace(/\n{3,}/g, '\n\n').trim();
  } catch (err) {
    throw new OcrError(
      err instanceof Error
        ? `Text recognition failed: ${err.message}`
        : 'Text recognition failed.',
    );
  }
}

/** Tear down the worker (frees memory). Safe to call when the window closes. */
export async function terminateOcr(): Promise<void> {
  if (!workerPromise) return;
  try {
    const worker = await workerPromise;
    await worker.terminate();
  } catch {
    /* ignore */
  } finally {
    workerPromise = null;
  }
}
