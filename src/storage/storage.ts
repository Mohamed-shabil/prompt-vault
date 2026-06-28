import type { VaultData } from '@/types';

const STORAGE_KEY = 'prompt-vault:data';
const PENDING_SELECTION_KEY = 'prompt-vault:pending-selection';
const PENDING_OCR_KEY = 'prompt-vault:pending-ocr';

const EMPTY_DATA: VaultData = { prompts: [] };

/**
 * Low-level, type-safe access to chrome.storage.local. Everything that touches
 * persistence goes through here so the rest of the app stays storage-agnostic.
 */
export const storage = {
  /** Read the full vault. Returns an empty vault if nothing is stored yet. */
  async readVault(): Promise<VaultData> {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const data = result[STORAGE_KEY] as VaultData | undefined;
    if (!data || !Array.isArray(data.prompts)) {
      return { ...EMPTY_DATA };
    }
    return data;
  },

  /** Persist the full vault. */
  async writeVault(data: VaultData): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  },

  /** Subscribe to external changes (e.g. saves from the context-menu window). */
  onVaultChanged(listener: (data: VaultData) => void): () => void {
    const handler = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ): void => {
      if (area !== 'local' || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue as VaultData | undefined;
      listener(next && Array.isArray(next.prompts) ? next : { ...EMPTY_DATA });
    };
    chrome.storage.onChanged.addListener(handler);
    return () => chrome.storage.onChanged.removeListener(handler);
  },

  // --- Pending selection handoff (context menu -> save window) ---

  async setPendingSelection(value: unknown): Promise<void> {
    await chrome.storage.local.set({ [PENDING_SELECTION_KEY]: value });
  },

  async takePendingSelection<T>(): Promise<T | null> {
    const result = await chrome.storage.local.get(PENDING_SELECTION_KEY);
    const value = result[PENDING_SELECTION_KEY] as T | undefined;
    if (value === undefined) return null;
    await chrome.storage.local.remove(PENDING_SELECTION_KEY);
    return value;
  },

  // --- Pending OCR job handoff (context menu / popup -> OCR window) ---

  async setPendingOcrJob(value: unknown): Promise<void> {
    await chrome.storage.local.set({ [PENDING_OCR_KEY]: value });
  },

  async takePendingOcrJob<T>(): Promise<T | null> {
    const result = await chrome.storage.local.get(PENDING_OCR_KEY);
    const value = result[PENDING_OCR_KEY] as T | undefined;
    if (value === undefined) return null;
    await chrome.storage.local.remove(PENDING_OCR_KEY);
    return value;
  },
};
