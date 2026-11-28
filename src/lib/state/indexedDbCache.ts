const DB_NAME = "bolkhata_cache_v1";
const STORE_NAME = "kv";
const DB_VERSION = 1;

const memoryFallback = new Map<string, unknown>();

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeCache<T>(key: string, value: T): Promise<void> {
  memoryFallback.set(key, value);
  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function readCache<T>(key: string): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) {
    return (memoryFallback.get(key) as T | undefined) ?? null;
  }

  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve((memoryFallback.get(key) as T | undefined) ?? null);
      };
    } catch {
      db.close();
      resolve((memoryFallback.get(key) as T | undefined) ?? null);
    }
  });
}

export const CACHE_KEYS = {
  TAPE: "calculator_tape",
  RATE_MEMORY: "rate_memory",
  CUSTOMERS: "khata_customers",
  ANALYTICS: "analytics_snapshot",
} as const;
