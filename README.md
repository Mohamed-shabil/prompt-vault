# Prompt Vault

Save selected text from any webpage as a reusable prompt, then search, manage,
and copy your prompts from the toolbar. Built as a Manifest V3 Chrome extension
with React, TypeScript, and Vite.

---

## Features

- **Save by right-click.** Highlight text on any page, right-click, and choose
  **Save to Prompt Vault**. A compact window opens with the selection
  pre-filled, ready for a title, tags, and category.
- **Instant search.** The popup searches titles, content, tags, and categories
  with partial, case-insensitive matching as you type.
- **Full CRUD.** Create, edit, and delete prompts. Deletes ask for confirmation.
- **One-click copy.** Copy any prompt's content to the clipboard with a toast
  confirmation.
- **Extract text from images (OCR), 100% offline.** Right-click any image and
  choose **Extract Image Text to Prompt Vault**, or drag/drop, upload, or paste
  an image into the OCR window. Recognition runs entirely in your browser via
  Tesseract.js + WebAssembly — no backend, no API calls, no cloud, and no
  internet needed (the language model is bundled, not downloaded).
- **Dark mode.** Follows your system theme by default; a toggle cycles
  Light → Dark → Auto and remembers your choice.
- **Productivity-first UI.** Search is the primary control, prompt bodies render
  in monospace, and the popup loads instantly with proper loading, empty, and
  error states.

All data is stored locally via the Chrome Storage API. Nothing leaves your
browser.

---

## Tech stack

| Concern        | Choice                              |
| -------------- | ----------------------------------- |
| Manifest       | Manifest V3                         |
| UI             | React 18 + TypeScript (strict mode) |
| Bundler        | Vite + `@crxjs/vite-plugin`         |
| Persistence    | `chrome.storage.local`              |
| Context menu   | `chrome.contextMenus`               |
| Clipboard      | `navigator.clipboard` (+ fallback)  |
| OCR            | Tesseract.js (WASM), fully bundled  |

---

## Project structure

```
prompt-vault/
├── manifest.config.ts        # Manifest V3 definition (typed)
├── vite.config.ts            # Vite + crxjs config, path alias, save entry
├── tsconfig*.json            # Strict TypeScript project references
├── public/
│   ├── icons/                # Extension icons (16/32/48/128)
│   └── tesseract/            # Bundled OCR engine: WASM core, worker, eng model
└── src/
    ├── popup/                # Toolbar popup entry (index.html, main, App)
    ├── save/                 # "Save to Prompt Vault" window entry
    ├── ocr/                  # "Extract Text from Image" window entry
    ├── pages/                # VaultPage, SavePromptPage, OcrPage
    ├── components/           # SearchBar, PromptList, PromptCard, PromptForm,
    │                         #   ConfirmDeleteModal, ToastProvider, Modal
    ├── hooks/                # usePrompts, useTheme, useToast
    ├── services/             # promptService (CRUD), ocrService (Tesseract)
    ├── storage/              # Type-safe chrome.storage.local wrapper
    ├── types/                # Prompt + OCR job domain types
    ├── background/           # Service worker: context menus, capture, handoff
    ├── content/              # Content script: selection + image-rect capture
    ├── utils/                # id, date, search, clipboard, image helpers
    └── styles/               # global.css (design tokens + light/dark themes)
```

### Architecture notes

The data flow is one-directional and layered:

```
UI (components / pages)
        │  calls
        ▼
hooks (usePrompts)  ──►  services (promptService)  ──►  storage (chrome.storage)
```

- **Components never touch storage directly** — they go through hooks and
  services, so persistence can change without rewriting the UI.
- **`promptService`** owns validation (e.g. required title) and timestamps.
- **`usePrompts`** subscribes to storage changes, so a prompt saved from the
  right-click window appears in the popup instantly without a reload.

### Prompt schema

```ts
interface Prompt {
  id: string;
  title: string;
  content: string;
  tags: string[];
  category: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}
```

---

## Getting started

### Prerequisites

- **Node.js 18+** and npm
- **Google Chrome** (or any Chromium browser: Edge, Brave, Arc)

### Install dependencies

```bash
npm install
```

---

## Development setup

Run the dev server with hot module reloading:

```bash
npm run dev
```

Then load the extension once:

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select the **`dist/`** folder.

With `npm run dev` running, edits to the source reload automatically. (Vite
writes the dev build to `dist/`, so you point Chrome at `dist/` in both dev and
production.)

Type-check without building:

```bash
npm run typecheck
```

---

## Production build

```bash
npm run build
```

This type-checks the project and outputs a packaged extension to **`dist/`**.

To install the production build:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the **`dist/`** folder.

To distribute or upload to the Chrome Web Store, zip the **contents** of
`dist/` (not the folder itself).

---

## Offline OCR (image → text)

Prompt Vault reads text out of images without any server. The whole Tesseract.js
pipeline — the WASM core, the worker, and the English language model — ships
inside the extension under `public/tesseract/`, so:

- **No backend, no API calls, no cloud, no AI service.**
- **No internet needed.** Nothing is downloaded at runtime; the model is bundled.
- **Nothing leaves your device.** Images and extracted text are never uploaded.

### Ways to extract text

1. **Right-click an image** on any site → **Extract Image Text to Prompt Vault**.
2. From the popup, click the **image icon** to open the OCR window, then
   **drag & drop**, **click to upload**, or **paste** (Ctrl/Cmd + V) an image.

### How the image is obtained

A two-step fallback keeps it working even on sites that lock down image URLs
(some Instagram/Facebook content):

1. **Direct fetch (preferred).** The image URL is fetched and decoded locally,
   at full resolution.
2. **Viewport capture (fallback).** If the URL can't be read, the visible tab is
   captured with `chrome.tabs.captureVisibleTab()` and cropped to the image's
   on-page rect, then OCR'd.

### Result dialog

After recognition you get an editable dialog — **Title**, **Extracted text**
(always editable), **Tags**, **Category** — with **Save to Prompt Vault**,
**Copy text**, and **Cancel**. Only the extracted text is stored; the original
image is never saved.

OCR runs asynchronously in a worker with a live progress indicator
("Recognizing text… 45%"), so the browser UI stays responsive. The parsed model
is reused within a window, and Tesseract caches it in IndexedDB for later.

### Errors handled

No text detected, corrupted images, unsupported formats, OCR failures,
cross-origin restrictions, and oversized images (auto-downscaled) all surface a
clear, friendly message.

> **Note on size:** bundling a full offline OCR engine makes the extension large
> (~30 MB unpacked). That's the cost of zero network dependency and full privacy.

---

## How to use

1. **Pin the extension** for quick access (puzzle-piece icon → pin Prompt Vault).
2. **Save text from a page:** select text, right-click,
   **Save to Prompt Vault**, fill in a title, then **Save prompt**.
3. **Extract text from an image:** right-click the image →
   **Extract Image Text to Prompt Vault** (or use the popup's image icon to
   drop / upload / paste).
4. **Add one manually:** click the toolbar icon → **+ New**.
5. **Find and copy:** open the popup, type in the search box, hit **Copy**.
6. **Edit or delete** from each card's actions; deletes ask to confirm.
7. **Switch themes** with the sun/moon/auto button in the header.

---

## Permissions, and why each is needed

| Permission              | Reason                                                       |
| ----------------------- | ----------------------------------------------------------- |
| `contextMenus`          | Adds the "Save…" and "Extract Image Text…" right-click items. |
| `storage`               | Stores your prompts and theme preference locally.           |
| `clipboardWrite`        | Copies prompt / extracted text to the clipboard.            |
| `activeTab`             | Reads the current selection when a menu item is used.       |
| `host_permissions` (`<all_urls>`) | Fetch an image by URL and capture the tab for OCR fallback. All processing stays local. |

The content security policy adds `'wasm-unsafe-eval'` so the bundled OCR WASM
core can run on extension pages.

---

## Available scripts

| Script              | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Start Vite dev server with HMR.              |
| `npm run build`     | Type-check and build to `dist/`.             |
| `npm run preview`   | Preview the production build.                |
| `npm run typecheck` | Run the TypeScript compiler with no emit.    |

---

## License

MIT — use it freely.
