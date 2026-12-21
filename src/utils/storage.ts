import { settingsOnly } from './settingsOnly.mjs';
import { StudioProject } from '../types/studio';

const DB_NAME = 'ava_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_SNAPSHOTS = 'snapshots';

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  label: string;
  savedAt: number;
  project: StudioProject;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const s = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
        s.createIndex('projectId', 'projectId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToDb(project: StudioProject): Promise<void> {
  const cleanProject: StudioProject = settingsOnly({ ...project, updatedAt: Date.now() });
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(cleanProject);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`ava_project_${project.id}`, JSON.stringify(cleanProject));
    } catch {
      // Ignore quota errors gracefully
    }
  }
}

export async function loadAllProjectsFromDb(): Promise<StudioProject[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<StudioProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve(req.result as StudioProject[]);
      req.onerror = () => reject(req.error);
    });
    return rows.map(settingsOnly).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    const fallback: StudioProject[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ava_project_')) {
        try {
          fallback.push(JSON.parse(localStorage.getItem(key) || '{}') as StudioProject);
        } catch {
          // Skip invalid record
        }
      }
    }
    return fallback.map(settingsOnly).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
}

export async function deleteProjectFromDb(projectId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(`ava_project_${projectId}`);
  }
}

export async function saveSnapshotToDb(project: StudioProject, label: string): Promise<ProjectSnapshot> {
  const snap: ProjectSnapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: project.id,
    label,
    savedAt: Date.now(),
    project: settingsOnly(project),
  };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put(snap);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback omitted for large snapshots
  }
  return snap;
}

export async function loadSnapshotsForProject(projectId: string): Promise<ProjectSnapshot[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<ProjectSnapshot[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const idx = tx.objectStore(STORE_SNAPSHOTS).index('projectId');
      const req = idx.getAll(projectId);
      req.onsuccess = () => resolve(req.result as ProjectSnapshot[]);
      req.onerror = () => reject(req.error);
    });
    return rows.sort((a, b) => b.savedAt - a.savedAt).slice(0, 20).map(s => ({...s, project: settingsOnly(s.project)}));
  } catch {
    return [];
  }
}

export function triggerFileDownload(content: string | Blob, filename: string, mimeType?: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
