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
import { sanitizeCommandName, type ScriptMode } from './scriptGenerator';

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
