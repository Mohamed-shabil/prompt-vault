/**
 * Generate a collision-resistant id. Uses the platform crypto when available
 * and falls back to a timestamp-based value in older runtimes.
 */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
