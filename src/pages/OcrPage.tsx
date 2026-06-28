import { useCallback, useEffect, useRef, useState } from 'react';
import { PromptForm } from '@/components/PromptForm';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/hooks/useTheme';
import { promptService, recognize, terminateOcr } from '@/services';
import { storage } from '@/storage';
import {
  blobToCanvas,
  captureToCanvas,
  fetchImageBlob,
  ImageError,
} from '@/utils/image';
import { copyToClipboard } from '@/utils/clipboard';
import type { NewPromptInput, PendingOcrJob } from '@/types';

type Phase =
  | { kind: 'init' }
  | { kind: 'await-upload' }
  | { kind: 'loading' }
  | { kind: 'recognizing'; percent: number; stage: string }
  | { kind: 'result'; text: string; defaultTitle: string; emptyWarning: boolean }
  | { kind: 'error'; message: string; allowUpload: boolean };

const LOCK_GLYPH = (
  <span className="brand__mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
      <rect
        x="3.5"
        y="6"
        width="17"
        height="14"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8 6V5a4 4 0 0 1 8 0v1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="13" r="1.8" fill="currentColor" />
    </svg>
  </span>
);

/**
 * Standalone window for "Extract Image Text to Prompt Vault" and for the popup's
 * image-upload entry. Runs Tesseract.js entirely in this page (off the main
 * thread via its worker), shows progress, then opens an editable result dialog.
 */
export function OcrPage() {
  const { notify } = useToast();
  useTheme();

  const [phase, setPhase] = useState<Phase>({ kind: 'init' });
  const jobRef = useRef<PendingOcrJob | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /** Run OCR on a prepared canvas/blob and move to the result state. */
  const runRecognition = useCallback(
    async (
      prepare: () => Promise<HTMLCanvasElement>,
      defaultTitle: string,
    ) => {
      setPhase({ kind: 'loading' });
      let canvas: HTMLCanvasElement;
      try {
        canvas = await prepare();
      } catch (err) {
        setPhase({
          kind: 'error',
          message:
            err instanceof ImageError
              ? err.message
              : 'Could not load this image.',
          allowUpload: true,
        });
        return;
      }

      setPhase({ kind: 'recognizing', percent: 0, stage: 'Preparing engine' });
      try {
        const text = await recognize(canvas, ({ percent, status }) => {
          const recognizing = status.includes('recogni');
          setPhase({
            kind: 'recognizing',
            percent: recognizing ? percent : 0,
            stage: recognizing ? 'Recognizing text' : 'Preparing engine',
          });
        });
        setPhase({
          kind: 'result',
          text,
          defaultTitle,
          emptyWarning: text.length === 0,
        });
      } catch (err) {
        setPhase({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Text recognition failed. Try another image.',
          allowUpload: true,
        });
      }
    },
    [],
  );

  /** Prepare a canvas from a context-menu image job (URL first, capture fallback). */
  const prepareFromJob = useCallback(
    async (job: PendingOcrJob): Promise<HTMLCanvasElement> => {
      // Method 1: fetch the image URL directly.
      if (job.srcUrl) {
        try {
          const blob = await fetchImageBlob(job.srcUrl);
          return await blobToCanvas(blob);
        } catch {
          // fall through to the capture fallback
        }
      }
      // Method 2: crop the captured screenshot to the image's rect.
      if (job.capture) {
        return await captureToCanvas(job.capture);
      }
      throw new ImageError(
        "This image couldn't be accessed directly. Upload or paste it instead.",
      );
    },
    [],
  );

  /** Handle a file/blob from upload, drop, or paste. */
  const handleFile = useCallback(
    (file: Blob | null) => {
      if (!file) return;
      if (file.type && !file.type.startsWith('image/')) {
        notify('That file is not an image.', 'error');
        return;
      }
      void runRecognition(() => blobToCanvas(file), 'Image text');
    },
    [notify, runRecognition],
  );

  // Load the pending job once on mount.
  useEffect(() => {
    let active = true;
    void storage
      .takePendingOcrJob<PendingOcrJob>()
      .then((job) => {
        if (!active) return;
        jobRef.current = job;
        if (job && job.mode === 'image') {
          const title = job.sourceTitle?.slice(0, 80) ?? 'Image text';
          void runRecognition(() => prepareFromJob(job), title);
        } else {
          setPhase({ kind: 'await-upload' });
        }
      })
      .catch(() => active && setPhase({ kind: 'await-upload' }));
    return () => {
      active = false;
    };
  }, [prepareFromJob, runRecognition]);

  // Paste an image anywhere in the window.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) =>
        i.type.startsWith('image/'),
      );
      if (item) {
        e.preventDefault();
        handleFile(item.getAsFile());
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFile]);

  // Free the OCR worker when the window closes.
  useEffect(() => {
    const onUnload = () => void terminateOcr();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  async function handleSave(input: NewPromptInput) {
    // Only the extracted text is stored — never the image.
    await promptService.create(input);
    notify('Saved to your vault', 'success');
    window.setTimeout(() => window.close(), 700);
  }

  async function handleCopy(text: string) {
    try {
      await copyToClipboard(text);
      notify('Text copied to clipboard', 'success');
    } catch {
      notify('Could not copy the text.', 'error');
    }
  }

  return (
    <div className="ocr-window">
      <header className="save-window__head">
        {LOCK_GLYPH}
        <h1 className="save-window__title">Extract Text from Image</h1>
      </header>

      {phase.kind === 'init' && (
        <div className="save-window__loading">Loading…</div>
      )}

      {phase.kind === 'await-upload' && (
        <UploadZone
          onPick={() => fileInputRef.current?.click()}
          onDropFile={handleFile}
        />
      )}

      {phase.kind === 'loading' && (
        <Status label="Loading image…" indeterminate />
      )}

      {phase.kind === 'recognizing' && (
        <Status
          label={
            phase.stage === 'Recognizing text'
              ? `Recognizing text… ${phase.percent}%`
              : 'Preparing OCR engine…'
          }
          percent={phase.stage === 'Recognizing text' ? phase.percent : null}
          indeterminate={phase.stage !== 'Recognizing text'}
        />
      )}

      {phase.kind === 'error' && (
        <div className="ocr-error">
          <div className="empty__mark ocr-error__mark" aria-hidden="true">
            !
          </div>
          <h2 className="empty__title">Couldn’t extract text</h2>
          <p className="empty__text">{phase.message}</p>
          <div className="ocr-error__actions">
            {phase.allowUpload && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose an image
              </button>
            )}
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => window.close()}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {phase.kind === 'result' && (
        <>
          {phase.emptyWarning && (
            <p className="ocr-warning" role="alert">
              No readable text was detected. You can type or edit below before
              saving.
            </p>
          )}
          <PromptForm
            key={phase.text}
            heading="Save extracted text"
            submitLabel="Save to Prompt Vault"
            contentLabel="Extracted text"
            secondaryAction={{ label: 'Copy text', onClick: handleCopy }}
            initial={{
              id: '',
              title: phase.defaultTitle,
              content: phase.text,
              tags: [],
              category: '',
              createdAt: '',
              updatedAt: '',
            }}
            onCancel={() => window.close()}
            onSubmit={handleSave}
          />
        </>
      )}

      {/* Hidden file input used by upload buttons. */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

/** Progress / status display with optional determinate bar. */
function Status({
  label,
  percent = null,
  indeterminate = false,
}: {
  label: string;
  percent?: number | null;
  indeterminate?: boolean;
}) {
  return (
    <div className="ocr-status" role="status" aria-live="polite">
      <div className="ocr-spinner" aria-hidden="true" />
      <p className="ocr-status__label">{label}</p>
      <div className="ocr-progress">
        <div
          className={`ocr-progress__bar${
            indeterminate ? ' ocr-progress__bar--indeterminate' : ''
          }`}
          style={
            indeterminate ? undefined : { width: `${percent ?? 0}%` }
          }
        />
      </div>
    </div>
  );
}

/** Drag/drop + click-to-upload surface for the image upload entry. */
function UploadZone({
  onPick,
  onDropFile,
}: {
  onPick: () => void;
  onDropFile: (file: Blob | null) => void;
}) {
  const [over, setOver] = useState(false);

  return (
    <div className="ocr-upload">
      <button
        type="button"
        className={`dropzone${over ? ' dropzone--over' : ''}`}
        onClick={onPick}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onDropFile(e.dataTransfer.files?.[0] ?? null);
        }}
      >
        <span className="dropzone__icon" aria-hidden="true">
          ⤓
        </span>
        <span className="dropzone__title">Drop an image here</span>
        <span className="dropzone__hint">
          or click to upload · paste with Ctrl/Cmd + V
        </span>
      </button>
      <p className="ocr-upload__note">
        Images are read on your device. Nothing is uploaded.
      </p>
    </div>
  );
}
