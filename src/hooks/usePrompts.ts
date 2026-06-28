import { useCallback, useEffect, useState } from 'react';
import { promptService } from '@/services';
import { storage } from '@/storage';
import type { NewPromptInput, Prompt, UpdatePromptInput } from '@/types';

interface UsePromptsResult {
  prompts: Prompt[];
  loading: boolean;
  error: string | null;
  createPrompt: (input: NewPromptInput) => Promise<void>;
  updatePrompt: (id: string, patch: UpdatePromptInput) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

/**
 * Owns the list of prompts and all mutations. Stays in sync with storage so a
 * prompt saved from the context-menu window appears here without a reload.
 */
export function usePrompts(): UsePromptsResult {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await promptService.list();
      setPrompts(data);
    } catch (err) {
      setError(toMessage(err, 'Could not load your prompts.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    // Keep the popup in sync with saves from other contexts.
    const unsubscribe = storage.onVaultChanged(() => {
      void refresh();
    });
    return unsubscribe;
  }, [refresh]);

  const createPrompt = useCallback(
    async (input: NewPromptInput) => {
      try {
        await promptService.create(input);
        await refresh();
      } catch (err) {
        throw new Error(toMessage(err, 'Could not save the prompt.'));
      }
    },
    [refresh],
  );

  const updatePrompt = useCallback(
    async (id: string, patch: UpdatePromptInput) => {
      try {
        await promptService.update(id, patch);
        await refresh();
      } catch (err) {
        throw new Error(toMessage(err, 'Could not update the prompt.'));
      }
    },
    [refresh],
  );

  const deletePrompt = useCallback(
    async (id: string) => {
      try {
        await promptService.remove(id);
        await refresh();
      } catch (err) {
        throw new Error(toMessage(err, 'Could not delete the prompt.'));
      }
    },
    [refresh],
  );

  return {
    prompts,
    loading,
    error,
    createPrompt,
    updatePrompt,
    deletePrompt,
    refresh,
  };
}

function toMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}
