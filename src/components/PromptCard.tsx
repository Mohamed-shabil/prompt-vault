import type { Prompt } from '@/types';
import { formatDate } from '@/utils/date';
import { preview } from '@/utils/search';

interface PromptCardProps {
  prompt: Prompt;
  onCopy: (prompt: Prompt) => void;
  onEdit: (prompt: Prompt) => void;
  onDelete: (prompt: Prompt) => void;
}

/** A single saved prompt: title, preview, tags, date, and quick actions. */
export function PromptCard({
  prompt,
  onCopy,
  onEdit,
  onDelete,
}: PromptCardProps) {
  return (
    <article className="card">
      <div className="card__rail" aria-hidden="true" />
      <div className="card__body">
        <header className="card__head">
          <h3 className="card__title" title={prompt.title}>
            {prompt.title}
          </h3>
          {prompt.category && (
            <span className="card__category">{prompt.category}</span>
          )}
        </header>

        <p className="card__preview">{preview(prompt.content)}</p>

        {prompt.tags.length > 0 && (
          <ul className="card__tags">
            {prompt.tags.map((tag) => (
              <li key={tag} className="tag">
                {tag}
              </li>
            ))}
          </ul>
        )}

        <footer className="card__foot">
          <time className="card__date" dateTime={prompt.createdAt}>
            {formatDate(prompt.createdAt)}
          </time>
          <div className="card__actions">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onCopy(prompt)}
            >
              Copy
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => onEdit(prompt)}
              aria-label={`Edit ${prompt.title}`}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm btn--danger"
              onClick={() => onDelete(prompt)}
              aria-label={`Delete ${prompt.title}`}
            >
              Delete
            </button>
          </div>
        </footer>
      </div>
    </article>
  );
}
