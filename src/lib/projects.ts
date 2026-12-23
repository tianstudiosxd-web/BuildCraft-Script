import { sanitizeCommandName, type ScriptMode } from './scriptGenerator';
import type { ItemEnchantment } from './enchantments';

export interface ChestSlotItem {
  id: string;
  count: number;
  name?: string;
  icon?: string;
  enchantments?: ItemEnchantment[];
}

export interface BuilderProject {
  id: string;
  title: string;
  blocks: Record<string, string>;
  chestInventories?: Record<string, (ChestSlotItem | null)[]>;
  medievalLootChests?: string[];
  scriptMode: ScriptMode;
  commandName: string;
  updatedAt: number;
  storage: 'local';
}

const LOCAL_STORAGE_KEY = 'gridbench_local_projects_v1';
const MAX_TITLE_LEN = 60;

export function sanitizeProjectTitle(raw: string): string {
  const cleaned = raw.trim().slice(0, MAX_TITLE_LEN);
  return cleaned || 'Untitled Build';
}

export function generateProjectId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `proj_${Date.now()}_${rand}`;
}

// ---------- LocalStorage CRUD ----------

export function listLocalProjects(): BuilderProject[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BuilderProject =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          item.blocks !== null &&
          typeof item.blocks === 'object' &&
          !Array.isArray(item.blocks),
      )
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export function saveLocalProject(project: BuilderProject): BuilderProject {
  const existing = listLocalProjects();
  const updated: BuilderProject = {
    ...project,
    title: sanitizeProjectTitle(project.title),
    commandName: sanitizeCommandName(project.commandName),
    updatedAt: Date.now(),
    storage: 'local',
  };
  const next = [updated, ...existing.filter((p) => p.id !== updated.id)].slice(0, 30);
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  return updated;
}

export function deleteLocalProject(id: string): void {
  const next = listLocalProjects().filter((p) => p.id !== id);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
}
