import { useMemo, useState } from 'react';
import { SearchBar } from '@/components/SearchBar';
import { PromptList } from '@/components/PromptList';
import { PromptForm } from '@/components/PromptForm';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { Modal } from '@/components/Modal';
import { usePrompts } from '@/hooks/usePrompts';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/hooks/useTheme';
import { storage } from '@/storage';
import type { NewPromptInput, Prompt, ThemePreference } from '@/types';
import { filterPrompts } from '@/utils/search';
import { copyToClipboard } from '@/utils/clipboard';

type Editing =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; prompt: Prompt };

const THEME_LABEL: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'Auto',
};

const THEME_GLYPH: Record<ThemePreference, string> = {
  light: '☀',
  dark: '☾',
  system: '◐',
};

/** The popup's main screen: search, list, and create/edit/delete flows. */
export function VaultPage() {
  const { prompts, loading, error, createPrompt, updatePrompt, deletePrompt } =
    usePrompts();
  const { notify } = useToast();
  const { preference, cycle } = useTheme();

  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing>({ mode: 'closed' });
  const [pendingDelete, setPendingDelete] = useState<Prompt | null>(null);

  const visible = useMemo(
    () => filterPrompts(prompts, query),
    [prompts, query],
  );

  async function handleCopy(prompt: Prompt) {
    try {
      await copyToClipboard(prompt.content);
      notify('Prompt copied to clipboard', 'success');
    } catch {
      notify('Could not copy. Check clipboard permissions.', 'error');
    }
  }

  async function handleCreate(input: NewPromptInput) {
    await createPrompt(input);
    setEditing({ mode: 'closed' });
    notify('Prompt saved', 'success');
  }

  async function handleUpdate(id: string, input: NewPromptInput) {
    await updatePrompt(id, input);
    setEditing({ mode: 'closed' });
    notify('Changes saved', 'success');
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const title = pendingDelete.title;
    await deletePrompt(pendingDelete.id);
    setPendingDelete(null);
    notify(`Deleted “${title}”`, 'info');
  }

  /** Open the OCR window in upload mode (drag / upload / paste an image). */
  async function handleImageOcr() {
    await storage.setPendingOcrJob({ mode: 'upload' });
    await chrome.windows.create({
      url: chrome.runtime.getURL('src/ocr/index.html'),
      type: 'popup',
      width: 480,
      height: 680,
    });
    window.close();
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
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
          <span className="brand__name">
            Prompt <strong>Vault</strong>
          </span>
        </div>

        <div className="topbar__actions">
          <button
            type="button"
            className="iconbtn"
            onClick={handleImageOcr}
            title="Extract text from an image"
            aria-label="Extract text from an image"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
              <rect
                x="2.5"
                y="3.5"
                width="15"
                height="13"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="7" cy="8" r="1.4" fill="currentColor" />
              <path
                d="m3.5 14 4-3.5 3 2.5 2.5-2 3.5 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="iconbtn"
            onClick={cycle}
            title={`Theme: ${THEME_LABEL[preference]}`}
            aria-label={`Switch theme. Current: ${THEME_LABEL[preference]}`}
          >
            <span aria-hidden="true">{THEME_GLYPH[preference]}</span>
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setEditing({ mode: 'create' })}
          >
            + New
          </button>
        </div>
      </header>

      <div className="searchwrap">
        <SearchBar
          value={query}
          onChange={setQuery}
          resultCount={visible.length}
        />
      </div>

      <main className="content">
        {error ? (
          <div className="empty">
            <div className="empty__mark" aria-hidden="true">
              !
            </div>
            <h2 className="empty__title">Something went wrong</h2>
            <p className="empty__text">{error}</p>
          </div>
        ) : (
          <PromptList
            prompts={visible}
            loading={loading}
            hasQuery={query.trim().length > 0}
            totalCount={prompts.length}
            onCopy={handleCopy}
            onEdit={(prompt) => setEditing({ mode: 'edit', prompt })}
            onDelete={(prompt) => setPendingDelete(prompt)}
            onCreateFirst={() => setEditing({ mode: 'create' })}
          />
        )}
      </main>

      {editing.mode !== 'closed' && (
        <Modal
          title={editing.mode === 'edit' ? 'Edit prompt' : 'New prompt'}
          onClose={() => setEditing({ mode: 'closed' })}
        >
          <PromptForm
            initial={editing.mode === 'edit' ? editing.prompt : undefined}
            onCancel={() => setEditing({ mode: 'closed' })}
            onSubmit={(input) =>
              editing.mode === 'edit'
                ? handleUpdate(editing.prompt.id, input)
                : handleCreate(input)
            }
          />
        </Modal>
      )}

      {pendingDelete && (
        <ConfirmDeleteModal
          promptTitle={pendingDelete.title}
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
