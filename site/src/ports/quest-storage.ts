export const QUEST_STORAGE_KEY = "kokumi.quest.v1";

export interface QuestStoragePort {
  read(): string | null;
  write(raw: string): void;
  clear(): void;
}
