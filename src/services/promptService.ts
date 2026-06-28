import { storage } from '@/storage';
import type { NewPromptInput, Prompt, UpdatePromptInput } from '@/types';
import { createId } from '@/utils/id';
import { nowIso } from '@/utils/date';

/**
 * Business logic for prompts. Validates input, stamps timestamps, and delegates
 * persistence to the storage layer. UI code talks to this, never to storage.
 */
export const promptService = {
  /** Return all prompts, newest first. */
  async list(): Promise<Prompt[]> {
    const { prompts } = await storage.readVault();
    return [...prompts].sort(
      (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
  },

  /** Create a new prompt. Throws if the title is empty. */
  async create(input: NewPromptInput): Promise<Prompt> {
    const title = input.title.trim();
    if (!title) {
      throw new Error('A title is required to save a prompt.');
    }

    const timestamp = nowIso();
    const prompt: Prompt = {
      id: createId(),
      title,
      content: input.content,
      tags: input.tags,
      category: input.category.trim(),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const vault = await storage.readVault();
    vault.prompts.push(prompt);
    await storage.writeVault(vault);
    return prompt;
  },

  /** Update an existing prompt. Throws if it does not exist or title is empty. */
  async update(id: string, patch: UpdatePromptInput): Promise<Prompt> {
    const vault = await storage.readVault();
    const index = vault.prompts.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error('That prompt no longer exists.');
    }

    if (patch.title !== undefined && !patch.title.trim()) {
      throw new Error('A title is required to save a prompt.');
    }

    const existing = vault.prompts[index];
    const updated: Prompt = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : existing.title,
      category:
        patch.category !== undefined
          ? patch.category.trim()
          : existing.category,
      updatedAt: nowIso(),
    };

    vault.prompts[index] = updated;
    await storage.writeVault(vault);
    return updated;
  },

  /** Delete a prompt by id. No-op if it is already gone. */
  async remove(id: string): Promise<void> {
    const vault = await storage.readVault();
    const next = vault.prompts.filter((p) => p.id !== id);
    if (next.length === vault.prompts.length) return;
    await storage.writeVault({ prompts: next });
  },
};
