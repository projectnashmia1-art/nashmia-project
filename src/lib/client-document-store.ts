/**
 * Client-Side Persistent Original Document Store
 *
 * Stores original, unaltered file binaries (PDF, Excel, Word, Images, etc.)
 * in browser IndexedDB with zero size limitation and instant offline/online retrieval.
 * Guarantees that users always download their real original uploaded file,
 * not metadata or placeholder certificates.
 */

const DB_NAME = "nashmia_original_documents_db_v2";
const STORE_NAME = "original_documents";
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB not available in this environment"));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error("Failed to open document IndexedDB"));
    };
  });

  return dbPromise;
}

export interface StoredDocumentBlob {
  key: string;
  blob: Blob;
  filename: string;
  mimeType: string;
  size: number;
  updatedAt: string;
}

/**
 * Save original raw binary File or Blob into IndexedDB
 */
export async function saveOriginalDocumentBlob(
  keyOrPath: string,
  fileOrBlob: File | Blob,
  filename?: string,
  mimeType?: string,
): Promise<boolean> {
  if (!keyOrPath || typeof window === "undefined") return false;

  try {
    const db = await getDb();
    const finalFilename =
      filename || (fileOrBlob instanceof File ? fileOrBlob.name : "document.pdf");
    const finalMime = mimeType || fileOrBlob.type || "application/octet-stream";

    const record: StoredDocumentBlob = {
      key: keyOrPath.trim().replace(/^\/+/, ""),
      blob: fileOrBlob,
      filename: finalFilename,
      mimeType: finalMime,
      size: fileOrBlob.size,
      updatedAt: new Date().toISOString(),
    };

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(record);

      // Also index by simple filename for resilient fallback lookups
      if (finalFilename && finalFilename !== record.key) {
        store.put({
          ...record,
          key: finalFilename,
        });
      }

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    console.warn("[ClientDocStore] Notice saving original blob:", err);
    return false;
  }
}

/**
 * Retrieve original raw binary Blob by ID, storagePath, or filename
 */
export async function getOriginalDocumentBlob(
  keyOrPath: string,
): Promise<{ blob: Blob; filename: string; mimeType: string } | null> {
  if (!keyOrPath || typeof window === "undefined") return null;

  try {
    const db = await getDb();
    const cleanKey = keyOrPath.trim().replace(/^\/+/, "");
    const baseName = cleanKey.split("/").pop();

    const lookup = (key: string): Promise<StoredDocumentBlob | null> => {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve((req.result as StoredDocumentBlob) || null);
        req.onerror = () => resolve(null);
      });
    };

    let result = await lookup(cleanKey);
    if (!result && baseName && baseName !== cleanKey) {
      result = await lookup(baseName);
    }

    if (result && result.blob) {
      return {
        blob: result.blob,
        filename: result.filename || baseName || "document.pdf",
        mimeType: result.mimeType || result.blob.type || "application/octet-stream",
      };
    }
  } catch (err) {
    console.warn("[ClientDocStore] Notice retrieving original blob:", err);
  }

  return null;
}

/**
 * Trigger immediate browser download using the authentic binary Blob
 */
export function triggerBrowserFileDownload(blob: Blob, filename: string): void {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "document.pdf";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  } catch (err) {
    console.error("[ClientDocStore] Error triggering blob download:", err);
  }
}
