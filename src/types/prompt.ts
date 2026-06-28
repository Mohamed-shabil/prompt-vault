/**
 * Core domain types for Prompt Vault.
 */

export interface Prompt {
  id: string;
  title: string;
  content: string;
  tags: string[];
  category: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/** Fields a user can supply when creating a prompt. */
export type NewPromptInput = Pick<
  Prompt,
  'title' | 'content' | 'tags' | 'category'
>;

/** Fields a user can change when editing a prompt. */
export type UpdatePromptInput = Partial<NewPromptInput>;

/** Shape persisted in chrome.storage.local. */
export interface VaultData {
  prompts: Prompt[];
}

export type ThemePreference = 'light' | 'dark' | 'system';

/** Temporary selection handed from the context menu to the save window. */
export interface PendingSelection {
  content: string;
  sourceUrl: string;
  sourceTitle: string;
}

/** A captured viewport screenshot plus the on-page rect of the target image. */
export interface CaptureData {
  dataUrl: string;
  rect: { x: number; y: number; width: number; height: number };
  devicePixelRatio: number;
}

/**
 * Job handed from the context menu (or popup) to the OCR window.
 * - `mode: 'image'`  — OCR a specific image found on a page.
 * - `mode: 'upload'` — let the user drop / upload / paste an image.
 */
export interface PendingOcrJob {
  mode: 'image' | 'upload';
  /** Direct image URL from the right-clicked element, when available. */
  srcUrl?: string;
  /** Fallback capture used when the image URL can't be fetched. */
  capture?: CaptureData;
  sourceUrl?: string;
  sourceTitle?: string;
}

export type OcrStatus =
  | 'idle'
  | 'loading-image'
  | 'recognizing'
  | 'done'
  | 'error';

export interface OcrProgress {
  status: OcrStatus;
  /** 0–100, meaningful while status is 'recognizing'. */
  percent: number;
  /** Human-readable stage label, e.g. "Recognizing text". */
  label: string;
}
