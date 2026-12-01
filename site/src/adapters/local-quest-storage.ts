import { QUEST_STORAGE_KEY, type QuestStoragePort } from "../ports/quest-storage";

export const QUEST_CHANGE_EVENT = "kokumi:quest-change";

function emitQuestChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(QUEST_CHANGE_EVENT));
  }
}

export function createLocalQuestStorage(): QuestStoragePort {
  return {
    read(): string | null {
      if (typeof window === "undefined") return null;
      try {
        return window.localStorage.getItem(QUEST_STORAGE_KEY);
      } catch {
        return null;
      }
    },
    write(raw: string): void {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(QUEST_STORAGE_KEY, raw);
        emitQuestChange();
      } catch {
        // Ignore private browsing quota errors.
      }
    },
    clear(): void {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(QUEST_STORAGE_KEY);
        emitQuestChange();
      } catch {
        // Ignore private browsing quota errors.
      }
    },
  };
}

export function createMemoryQuestStorage(initial: string | null = null): QuestStoragePort {
  let value = initial;
  return {
    read: () => value,
    write: (raw) => {
      value = raw;
    },
    clear: () => {
      value = null;
    },
  };
}
