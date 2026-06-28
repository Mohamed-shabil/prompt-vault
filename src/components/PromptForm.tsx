import { useState, type FormEvent } from 'react';
import type { NewPromptInput, Prompt } from '@/types';
import { parseTags, stringifyTags } from '@/utils/search';

interface PromptFormProps {
  /** When provided with an id, the form edits this prompt; otherwise creates. */
  initial?: Prompt;
  onSubmit: (input: NewPromptInput) => Promise<void>;
  onCancel: () => void;
  /** Override the heading (e.g. "Extract text from image"). */
  heading?: string;
  /** Override the submit button label. */
  submitLabel?: string;
  /** Label for the content field (e.g. "Extracted text"). */
  contentLabel?: string;
  /** Optional extra action shown in the footer (e.g. "Copy text"). */
  secondaryAction?: { label: string; onClick: (currentContent: string) => void };
}

/** Create/edit form for a prompt. Inline-validates the required title. */
export function PromptForm({
  initial,
  onSubmit,
  onCancel,
  heading,
  submitLabel,
  contentLabel = 'Prompt',
  secondaryAction,
}: PromptFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [tags, setTags] = useState(stringifyTags(initial?.tags ?? []));
  const [category, setCategory] = useState(initial?.category ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // A pre-filled form with no id (e.g. the save window) is still a "create".
  const isEditing = Boolean(initial?.id);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give your prompt a title so you can find it later.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title,
        content,
        tags: parseTags(tags),
        category,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save the prompt.',
      );
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <header className="form__head">
        <h2 className="form__title">
          {heading ?? (isEditing ? 'Edit prompt' : 'New prompt')}
        </h2>
      </header>

      <div className="form__body">
        <label className="field">
          <span className="field__label">
            Title <span className="field__req">required</span>
          </span>
          <input
            className="field__input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Bug report summarizer"
            maxLength={120}
          />
        </label>

        <label className="field">
          <span className="field__label">{contentLabel}</span>
          <textarea
            className="field__input field__textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="The reusable text you want to copy later…"
            rows={7}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field__label">Tags</span>
            <input
              className="field__input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="comma, separated"
            />
          </label>

          <label className="field">
            <span className="field__label">Category</span>
            <input
              className="field__input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Writing"
            />
          </label>
        </div>

        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}
      </div>

      <footer className="form__foot">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
        {secondaryAction && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => secondaryAction.onClick(content)}
            disabled={saving}
          >
            {secondaryAction.label}
          </button>
        )}
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving
            ? 'Saving…'
            : (submitLabel ??
              (isEditing ? 'Save changes' : 'Save prompt'))}
        </button>
      </footer>
    </form>
  );
}
