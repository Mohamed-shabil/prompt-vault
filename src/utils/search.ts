import type { Prompt } from '@/types';

/**
 * Filter prompts by a free-text query. Matches (partial, case-insensitive)
 * against title, content, tags, and category.
 */
export function filterPrompts(prompts: Prompt[], query: string): Prompt[] {
  const q = query.trim().toLowerCase();
  if (!q) return prompts;

  return prompts.filter((p) => {
    const haystack = [
      p.title,
      p.content,
      p.category,
      ...p.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/** Turn a comma-separated tag string into a clean, de-duplicated array. */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const tag = part.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

/** Render a tag array back into an editable comma-separated string. */
export function stringifyTags(tags: string[]): string {
  return tags.join(', ');
}

/** Truncate text to a preview length without cutting mid-word too harshly. */
export function preview(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}…`;
}
