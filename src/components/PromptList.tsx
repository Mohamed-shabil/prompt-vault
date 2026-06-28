import type { Prompt } from '@/types';
import { PromptCard } from './PromptCard';

interface PromptListProps {
  prompts: Prompt[];
  loading: boolean;
  hasQuery: boolean;
  totalCount: number;
  onCopy: (prompt: Prompt) => void;
  onEdit: (prompt: Prompt) => void;
  onDelete: (prompt: Prompt) => void;
  onCreateFirst: () => void;
}

/** Renders the prompt collection, including loading and empty states. */
export function PromptList({
  prompts,
  loading,
  hasQuery,
  totalCount,
  onCopy,
  onEdit,
  onDelete,
  onCreateFirst,
}: PromptListProps) {
  if (loading) {
    return (
      <div className="list">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card card--skeleton" aria-hidden="true">
            <div className="card__rail" />
            <div className="card__body">
              <div className="skeleton skeleton--title" />
              <div className="skeleton skeleton--line" />
              <div className="skeleton skeleton--line short" />
            </div>
          </div>
        ))}
        <span className="sr-only">Loading prompts…</span>
      </div>
    );
  }

  if (prompts.length === 0) {
    // Empty because nothing exists vs. nothing matched the search.
    if (totalCount === 0) {
      return (
        <div className="empty">
          <div className="empty__mark" aria-hidden="true">
            ▤
          </div>
          <h2 className="empty__title">Your vault is empty</h2>
          <p className="empty__text">
            Highlight text on any page and right-click “Save to Prompt Vault,”
            or add one here.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onCreateFirst}
          >
            New prompt
          </button>
        </div>
      );
    }

    return (
      <div className="empty">
        <div className="empty__mark" aria-hidden="true">
          ⌕
        </div>
        <h2 className="empty__title">No matches</h2>
        <p className="empty__text">
          {hasQuery
            ? 'Nothing matched that search. Try a shorter term.'
            : 'No prompts to show.'}
        </p>
      </div>
    );
  }

  return (
    <div className="list">
      {prompts.map((prompt) => (
        <PromptCard
          key={prompt.id}
          prompt={prompt}
          onCopy={onCopy}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
