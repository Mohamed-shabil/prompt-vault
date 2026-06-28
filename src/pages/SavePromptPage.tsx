import { useEffect, useState } from 'react';
import { PromptForm } from '@/components/PromptForm';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/hooks/useTheme';
import { promptService } from '@/services';
import { storage } from '@/storage';
import type { NewPromptInput, PendingSelection } from '@/types';

/**
 * Standalone window opened from the "Save to Prompt Vault" context-menu item.
 * Pre-fills the form with the captured selection, then closes on save.
 */
export function SavePromptPage() {
  const { notify } = useToast();
  useTheme();

  const [pending, setPending] = useState<PendingSelection | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    void storage
      .takePendingSelection<PendingSelection>()
      .then((value) => {
        if (!active) return;
        setPending(value);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(input: NewPromptInput) {
    await promptService.create(input);
    notify('Saved to your vault', 'success');
    setDone(true);
    // Give the toast a beat, then close the window.
    window.setTimeout(() => window.close(), 700);
  }

  const initialTitle = pending?.sourceTitle?.slice(0, 80) ?? '';
  const initialContent = pending?.content ?? '';

  return (
    <div className="save-window">
      <header className="save-window__head">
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
        <h1 className="save-window__title">Save to Prompt Vault</h1>
      </header>

      {!loaded ? (
        <div className="save-window__loading">Loading selection…</div>
      ) : done ? (
        <div className="save-window__loading">Saved. Closing…</div>
      ) : (
        <PromptForm
          key={initialContent}
          initial={{
            id: '',
            title: initialTitle,
            content: initialContent,
            tags: [],
            category: '',
            createdAt: '',
            updatedAt: '',
          }}
          onCancel={() => window.close()}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}
