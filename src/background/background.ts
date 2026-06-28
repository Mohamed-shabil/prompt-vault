import { storage } from '@/storage';
import type { CaptureData, PendingOcrJob, PendingSelection } from '@/types';

const SAVE_MENU_ID = 'prompt-vault:save-selection';
const OCR_MENU_ID = 'prompt-vault:ocr-image';
const SAVE_PAGE = 'src/save/index.html';
const OCR_PAGE = 'src/ocr/index.html';

/** (Re)create the context-menu items. Runs on install and on startup. */
function registerContextMenus(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: SAVE_MENU_ID,
      title: 'Save to Prompt Vault',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: OCR_MENU_ID,
      title: 'Extract Image Text to Prompt Vault',
      contexts: ['image'],
    });
  });
}

chrome.runtime.onInstalled.addListener(registerContextMenus);
chrome.runtime.onStartup.addListener(registerContextMenus);

/** Open one of the extension's standalone popup windows. */
async function openWindow(page: string, width: number, height: number): Promise<void> {
  await chrome.windows.create({
    url: chrome.runtime.getURL(page),
    type: 'popup',
    width,
    height,
  });
}

/** Ask the page's content script for the live text selection (fallback). */
async function requestSelectionFromTab(tabId: number): Promise<string> {
  try {
    const res = (await chrome.tabs.sendMessage(tabId, {
      type: 'PROMPT_VAULT_GET_SELECTION',
    })) as { text?: string } | undefined;
    return res?.text ?? '';
  } catch {
    return '';
  }
}

/** Ask the content script for the rect of the last right-clicked image. */
async function requestImageRectFromTab(
  tabId: number,
): Promise<CaptureData['rect'] | null> {
  try {
    const res = (await chrome.tabs.sendMessage(tabId, {
      type: 'PROMPT_VAULT_GET_IMAGE_RECT',
    })) as { rect?: CaptureData['rect'] } | undefined;
    return res?.rect ?? null;
  } catch {
    return null;
  }
}

/** Capture the visible viewport of a window as a PNG data URL. */
async function captureViewport(windowId: number): Promise<string | null> {
  try {
    return await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  } catch {
    return null;
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  // --- Save selected text ---
  if (info.menuItemId === SAVE_MENU_ID) {
    void (async () => {
      let content = info.selectionText ?? '';
      if (!content && tab?.id !== undefined) {
        content = await requestSelectionFromTab(tab.id);
      }
      const pending: PendingSelection = {
        content,
        sourceUrl: tab?.url ?? '',
        sourceTitle: tab?.title ?? '',
      };
      await storage.setPendingSelection(pending);
      await openWindow(SAVE_PAGE, 460, 620);
    })();
    return;
  }

  // --- Extract image text (OCR) ---
  if (info.menuItemId === OCR_MENU_ID) {
    void (async () => {
      const tabId = tab?.id;
      const windowId = tab?.windowId;

      // Build a capture fallback while the image is still on screen.
      let capture: CaptureData | undefined;
      if (tabId !== undefined && windowId !== undefined) {
        const [rect, dataUrl] = await Promise.all([
          requestImageRectFromTab(tabId),
          captureViewport(windowId),
        ]);
        if (rect && dataUrl) {
          capture = { rect, dataUrl, devicePixelRatio: 1 };
          // The content script reports rect in CSS px; it also sends the dpr.
          const dpr = await requestDpr(tabId);
          capture.devicePixelRatio = dpr;
        }
      }

      const job: PendingOcrJob = {
        mode: 'image',
        srcUrl: info.srcUrl,
        capture,
        sourceUrl: tab?.url ?? '',
        sourceTitle: tab?.title ?? '',
      };
      await storage.setPendingOcrJob(job);
      await openWindow(OCR_PAGE, 480, 680);
    })();
  }
});

/** Read devicePixelRatio from the content script. */
async function requestDpr(tabId: number): Promise<number> {
  try {
    const res = (await chrome.tabs.sendMessage(tabId, {
      type: 'PROMPT_VAULT_GET_DPR',
    })) as { dpr?: number } | undefined;
    return res?.dpr ?? 1;
  } catch {
    return 1;
  }
}
