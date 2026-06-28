import { useRef } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  resultCount: number;
  autoFocus?: boolean;
}

/**
 * The popup's primary control: a command-palette-style search across titles,
 * content, tags, and categories. Results update on every keystroke.
 */
export function SearchBar({
  value,
  onChange,
  resultCount,
  autoFocus = true,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="searchbar">
      <span className="searchbar__icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <circle
            cx="9"
            cy="9"
            r="6"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="m14 14 3.5 3.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <input
        ref={inputRef}
        className="searchbar__input"
        type="text"
        // eslint-disable-next-line jsx-a11y/no-autofocus -- intentional: search is the popup's main task
        autoFocus={autoFocus}
        placeholder="Search prompts, tags, categories…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search prompts"
        spellCheck={false}
      />
      {value && (
        <button
          type="button"
          className="searchbar__clear"
          aria-label="Clear search"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          ×
        </button>
      )}
      {value && (
        <span className="searchbar__count">
          {resultCount} {resultCount === 1 ? 'result' : 'results'}
        </span>
      )}
    </div>
  );
}
