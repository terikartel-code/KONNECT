const DB_NAME = 'hallpass_media_db';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface StoredMediaEntry {
  id: string;
  kind: 'image' | 'audio' | 'attachment';
  dataUrl: string;
  sizeBytes: number;
  createdAt: string;
}

export async function saveMediaToVault(
  id: string,
  kind: StoredMediaEntry['kind'],
  dataUrl: string
): Promise<void> {
  try {
    const db = await openMediaDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const entry: StoredMediaEntry = {
      id,
      kind,
      dataUrl,
      sizeBytes: new Blob([dataUrl]).size,
      createdAt: new Date().toISOString(),
    };
    store.put(entry);
  } catch {
    // Graceful fallback if IndexedDB is restricted
  }
}

export async function listVaultEntries(): Promise<StoredMediaEntry[]> {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredMediaEntry[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function clearMediaVault(): Promise<void> {
  try {
    const db = await openMediaDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
  } catch {
    // Ignore
  }
}

export interface StorageBreakdown {
  localStateBytes: number;
  vaultBytes: number;
  vaultItemCount: number;
  browserQuotaBytes: number | null;
  browserUsageBytes: number | null;
}

export async function inspectAppStorage(): Promise<StorageBreakdown> {
  const rawState = localStorage.getItem('hallpass_v1_state') || '';
  const localStateBytes = new Blob([rawState]).size;
  const entries = await listVaultEntries();
  const vaultBytes = entries.reduce((sum, e) => sum + e.sizeBytes, 0);

  let browserQuotaBytes: number | null = null;
  let browserUsageBytes: number | null = null;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      browserQuotaBytes = est.quota ?? null;
      browserUsageBytes = est.usage ?? null;
    }
  } catch {
    // Ignore
  }

  return {
    localStateBytes,
    vaultBytes,
    vaultItemCount: entries.length,
    browserQuotaBytes,
    browserUsageBytes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export type BrowserPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function queryBrowserPermission(
  name: 'camera' | 'microphone' | 'notifications' | 'geolocation'
): Promise<BrowserPermissionState> {
  try {
    if (name === 'notifications') {
      if (typeof Notification === 'undefined') return 'unsupported';
      return Notification.permission === 'default' ? 'prompt' : Notification.permission;
    }
    if (navigator.permissions && navigator.permissions.query) {
      const status = await navigator.permissions.query({
        name: name as PermissionName,
      });
      return status.state;
    }
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export function captureVideoFrameAsDataUrl(
  video: HTMLVideoElement,
  targetSize = 400
): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;
  const side = Math.min(vw, vh);
  const sx = (vw - side) / 2;
  const sy = (vh - side) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // Mirror horizontally to match selfie preview
  ctx.translate(targetSize, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, side, side, 0, 0, targetSize, targetSize);
  return canvas.toDataURL('image/jpeg', 0.86);
}

export function processAvatarFile(file: File, targetSize = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
          if (!side) {
            resolve(rawUrl);
            return;
          }
          const sx = ((img.naturalWidth || img.width) - side) / 2;
          const sy = ((img.naturalHeight || img.height) - side) / 2;
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function compressImageFileToDataUrl(
  file: File,
  maxDim = 720,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (!w || !h) {
            resolve(rawUrl);
            return;
          }
          const scale = Math.min(1, maxDim / Math.max(w, h));
          const targetW = Math.max(1, Math.round(w * scale));
          const targetH = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

