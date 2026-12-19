import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { makeBlockKey, sanitizeCommandName, type ScriptMode } from './scriptGenerator';

export interface BuilderProject {
  id: string;
  title: string;
  blocks: Record<string, string>;
  scriptMode: ScriptMode;
  commandName: string;
  updatedAt: number;
  storage: 'cloud' | 'local';
}

interface FirestoreProjectPayload {
  ownerId: string;
  title: string;
  palette: string[];
  blocks: Record<string, number>;
  blockCount: number;
  scriptMode: ScriptMode;
  commandName: string;
}

const LOCAL_STORAGE_KEY = 'bedrockcraft_local_projects_v1';
const MAX_TITLE_LEN = 60;
const MAX_BLOCKS = 4096;
const MAX_PALETTE = 128;

export function sanitizeProjectTitle(raw: string): string {
  const cleaned = raw.trim().slice(0, MAX_TITLE_LEN);
  return cleaned || 'Untitled Build';
}

export function generateProjectId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `proj_${Date.now()}_${rand}`;
}

function encodeBlocksForFirestore(blocks: Record<string, string>): {
  palette: string[];
  encoded: Record<string, number>;
  blockCount: number;
} {
  const palette: string[] = [];
  const paletteIndex = new Map<string, number>();
  const encoded: Record<string, number> = {};
  let count = 0;

  for (const [key, blockId] of Object.entries(blocks)) {
    if (count >= MAX_BLOCKS) break;
    let idx = paletteIndex.get(blockId);
    if (idx === undefined) {
      if (palette.length >= MAX_PALETTE) continue;
      idx = palette.length;
      palette.push(blockId);
      paletteIndex.set(blockId, idx);
    }
    encoded[key] = idx;
    count++;
  }

  return { palette, encoded, blockCount: count };
}

function decodeBlocksFromFirestore(
  palette: unknown,
  encoded: unknown,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!Array.isArray(palette) || !encoded || typeof encoded !== 'object') {
    return result;
  }
  for (const [key, idx] of Object.entries(encoded as Record<string, unknown>)) {
    if (typeof idx === 'number' && typeof palette[idx] === 'string') {
      result[key] = palette[idx];
    }
  }
  return result;
}

// ---------- Starter Templates (now showcasing stairs, bed, torch & lantern!) ----------

function buildStarterCottage(): Record<string, string> {
  const b: Record<string, string> = {};
  const set = (x: number, y: number, z: number, id: string) => {
    b[makeBlockKey(x, y, z)] = id;
  };
  // Grass & cobble base pad (7x7)
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      set(x, 0, z, Math.abs(x) <= 2 && Math.abs(z) <= 2 ? 'minecraft:cobblestone' : 'minecraft:grass_block');
    }
  }
  // Corner oak logs
  for (let y = 1; y <= 3; y++) {
    set(-2, y, -2, 'minecraft:oak_log');
    set(2, y, -2, 'minecraft:oak_log');
    set(-2, y, 2, 'minecraft:oak_log');
    set(2, y, 2, 'minecraft:oak_log');
  }
  // Oak plank walls with glass windows and doorway
  for (let y = 1; y <= 3; y++) {
    for (let i = -1; i <= 1; i++) {
      set(i, y, -2, y === 2 && i === 0 ? 'minecraft:glass' : 'minecraft:oak_planks');
      set(-2, y, i, y === 2 && i === 0 ? 'minecraft:glass' : 'minecraft:oak_planks');
      set(2, y, i, y === 2 && i === 0 ? 'minecraft:glass' : 'minecraft:oak_planks');
      if (!(i === 0 && (y === 1 || y === 2))) {
        set(i, y, 2, 'minecraft:oak_planks');
      }
    }
  }
  // Interior cozy decor (bed, chest, crafting table, furnace, lanterns & wall-mounted torches)
  set(-1, 1, -1, 'minecraft:bed');
  set(1, 1, -1, 'minecraft:furnace');
  set(0, 1, -1, 'minecraft:crafting_table');
  set(-1, 1, 0, 'minecraft:chest');
  set(1, 1, 0, 'minecraft:bookshelf');
  set(0, 1, 2, 'minecraft:wooden_door');
  set(-1, 2, 3, 'minecraft:torch[wall=south]');
  set(1, 2, 3, 'minecraft:torch[wall=south]');
  set(1, 1, 3, 'minecraft:stone_button[wall=south]');
  set(0, 3, 0, 'minecraft:lantern');
  // Entry stairs step
  set(0, 0, 3, 'minecraft:oak_stairs');
  // Pitched spruce stair roof!
  for (let z = -2; z <= 2; z++) {
    set(-3, 3, z, 'minecraft:spruce_stairs[facing=east]');
    set(-2, 4, z, 'minecraft:spruce_stairs[facing=east]');
    set(-1, 5, z, 'minecraft:spruce_stairs[facing=east]');
    set(0, 5, z, 'minecraft:spruce_planks');
    set(1, 5, z, 'minecraft:spruce_stairs[facing=west]');
    set(2, 4, z, 'minecraft:spruce_stairs[facing=west]');
    set(3, 3, z, 'minecraft:spruce_stairs[facing=west]');
  }
  return b;
}

function buildStarterPortal(): Record<string, string> {
  const b: Record<string, string> = {};
  const set = (x: number, y: number, z: number, id: string) => {
    b[makeBlockKey(x, y, z)] = id;
  };
  for (let x = -3; x <= 3; x++) {
    for (let z = -2; z <= 2; z++) {
      set(x, 0, z, (x + z) % 2 === 0 ? 'minecraft:netherrack' : 'minecraft:deepslate_bricks');
    }
  }
  for (let x = -1; x <= 2; x++) {
    set(x, 1, 0, 'minecraft:obsidian');
    set(x, 5, 0, 'minecraft:obsidian');
  }
  for (let y = 2; y <= 4; y++) {
    set(-1, y, 0, y === 3 ? 'minecraft:crying_obsidian' : 'minecraft:obsidian');
    set(2, y, 0, y === 2 ? 'minecraft:crying_obsidian' : 'minecraft:obsidian');
  }
  set(-2, 1, 1, 'minecraft:blackstone_stairs');
  set(3, 1, 1, 'minecraft:blackstone_stairs');
  set(-2, 1, -1, 'minecraft:soul_lantern');
  set(3, 1, -1, 'minecraft:soul_lantern');
  set(-1, 1, 1, 'minecraft:soul_torch');
  set(2, 1, 1, 'minecraft:soul_torch');
  return b;
}

function buildStarterTower(): Record<string, string> {
  const b: Record<string, string> = {};
  const set = (x: number, y: number, z: number, id: string) => {
    b[makeBlockKey(x, y, z)] = id;
  };
  for (let y = 0; y <= 7; y++) {
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        const edgeX = Math.abs(x) === 2;
        const edgeZ = Math.abs(z) === 2;
        if (y === 0) {
          set(x, y, z, 'minecraft:stone_bricks');
        } else if (edgeX && edgeZ) {
          set(x, y, z, 'minecraft:deepslate_bricks');
        } else if ((edgeX || edgeZ) && y < 7) {
          if (y === 6) {
            set(x, y, z, 'minecraft:stone_bricks');
          } else if ((x === 0 || z === 0) && (y === 3 || y === 4)) {
            set(x, y, z, 'minecraft:glass');
          } else if (z === 2 && x === 0 && (y === 1 || y === 2)) {
            // doorway
          } else {
            set(x, y, z, 'minecraft:quartz_block');
          }
        }
      }
    }
  }
  set(0, 0, 3, 'minecraft:stone_brick_stairs');
  set(-1, 1, 3, 'minecraft:lantern');
  set(1, 1, 3, 'minecraft:lantern');
  for (let x = -2; x <= 2; x += 2) {
    set(x, 7, -2, 'minecraft:stone_brick_stairs[facing=south]');
    set(x, 7, 2, 'minecraft:stone_brick_stairs[facing=north]');
  }
  set(0, 7, 0, 'minecraft:diamond_block');
  set(0, 8, 0, 'minecraft:sea_lantern');
  return b;
}

export const STARTER_TEMPLATES: Array<{
  id: string;
  title: string;
  description: string;
  blocks: () => Record<string, string>;
}> = [
  {
    id: 'cottage',
    title: 'Cozy Oak Cottage',
    description: 'Oak house with spruce stair roof, bed, chest, torches, and lantern.',
    blocks: buildStarterCottage,
  },
  {
    id: 'portal',
    title: 'Nether Portal',
    description: 'Obsidian frame flanked by blackstone stairs and soul lanterns.',
    blocks: buildStarterPortal,
  },
  {
    id: 'tower',
    title: 'Quartz Watchtower',
    description: 'Quartz & deepslate tower with stone brick stairs and sea lantern.',
    blocks: buildStarterTower,
  },
];

// ---------- LocalStorage CRUD (Guest Mode) ----------

export function listLocalProjects(): BuilderProject[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is BuilderProject => item && typeof item.id === 'string' && typeof item.blocks === 'object')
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
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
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

// ---------- Cloud Firestore CRUD (Signed-In Google Mode) ----------

export async function listCloudProjects(): Promise<BuilderProject[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const colPath = `users/${uid}/projects`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const updatedMs =
        d.updatedAt && typeof d.updatedAt.toMillis === 'function'
          ? d.updatedAt.toMillis()
          : Date.now();
      return {
        id: docSnap.id,
        title: typeof d.title === 'string' ? d.title : 'Untitled Build',
        blocks: decodeBlocksFromFirestore(d.palette, d.blocks),
        scriptMode: d.scriptMode === 'detailed' ? 'detailed' : 'compact',
        commandName: typeof d.commandName === 'string' ? d.commandName : 'my_build',
        updatedAt: updatedMs,
        storage: 'cloud' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveCloudProject(
  project: BuilderProject,
  isNew: boolean,
): Promise<BuilderProject> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('User is not signed in.');

  const colPath = `users/${uid}/projects`;
  const docPath = `${colPath}/${project.id}`;
  const docRef = doc(db, colPath, project.id);

  const { palette, encoded, blockCount } = encodeBlocksForFirestore(project.blocks);
  const safeTitle = sanitizeProjectTitle(project.title);
  const safeCmd = sanitizeCommandName(project.commandName);

  const basePayload: FirestoreProjectPayload = {
    ownerId: uid,
    title: safeTitle,
    palette,
    blocks: encoded,
    blockCount,
    scriptMode: project.scriptMode,
    commandName: safeCmd,
  };

  try {
    if (isNew) {
      await setDoc(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        title: basePayload.title,
        palette: basePayload.palette,
        blocks: basePayload.blocks,
        blockCount: basePayload.blockCount,
        scriptMode: basePayload.scriptMode,
        commandName: basePayload.commandName,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...project,
      title: safeTitle,
      commandName: safeCmd,
      updatedAt: Date.now(),
      storage: 'cloud',
    };
  } catch (error) {
    if (!isNew && error instanceof Error && /not-found|No document to update/i.test(error.message)) {
      try {
        await setDoc(docRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          ...project,
          title: safeTitle,
          commandName: safeCmd,
          updatedAt: Date.now(),
          storage: 'cloud',
        };
      } catch (createError) {
        handleFirestoreError(createError, OperationType.CREATE, docPath);
      }
    }
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
  }
}

export async function deleteCloudProject(id: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const docPath = `users/${uid}/projects/${id}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/projects`, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
