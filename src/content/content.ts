/**
 * Content script. Two jobs, both as robust fallbacks for the background worker:
 *  1. Return the current text selection (when info.selectionText is empty).
 *  2. Return the on-page rect of the last right-clicked image, so the background
 *     can crop a captureVisibleTab() screenshot when the image URL is blocked.
 * It never sends data anywhere — it only answers the extension's own messages.
 */

interface ImageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

let lastImageRect: ImageRect | null = null;

// Remember the geometry of the image under the cursor on right-click.
document.addEventListener(
  'contextmenu',
  (event) => {
    const target = event.target as Element | null;
    if (target && target.tagName === 'IMG') {
      const r = target.getBoundingClientRect();
      lastImageRect = { x: r.x, y: r.y, width: r.width, height: r.height };
    } else {
      lastImageRect = null;
    }
  },
  true,
);

type Message =
  | { type: 'PROMPT_VAULT_GET_SELECTION' }
  | { type: 'PROMPT_VAULT_GET_IMAGE_RECT' }
  | { type: 'PROMPT_VAULT_GET_DPR' };

function isMessage(msg: unknown): msg is Message {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    typeof (msg as { type?: unknown }).type === 'string' &&
    (msg as { type: string }).type.startsWith('PROMPT_VAULT_')
  );
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isMessage(message)) return undefined;

  switch (message.type) {
    case 'PROMPT_VAULT_GET_SELECTION':
      sendResponse({ text: window.getSelection()?.toString() ?? '' });
      return true;
    case 'PROMPT_VAULT_GET_IMAGE_RECT':
      sendResponse({ rect: lastImageRect });
      return true;
    case 'PROMPT_VAULT_GET_DPR':
      sendResponse({ dpr: window.devicePixelRatio || 1 });
      return true;
    default:
      return undefined;
  }
});
