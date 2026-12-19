/**
 * Keeps the voucher file the admin just chose in this browser (IndexedDB), keyed by the staged batch it became.
 * The backend cannot create a reward from a file row, so when a file names a reward that does not exist yet the admin creates it
 * first, and the same file is then checked again without being picked a second time. Best effort: any failure just means "pick it again".
 */
const DB = "fl-admin-staged";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = fn(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function stageFile(batchId: string, file: File): Promise<void> {
  try {
    await run("readwrite", (s) => s.put(file, batchId));
  } catch {
    /* storage unavailable: the admin will pick the file again */
  }
}

export async function stagedFile(batchId: string): Promise<File | undefined> {
  try {
    const found = await run<unknown>("readonly", (s) => s.get(batchId));
    return found instanceof File ? found : undefined;
  } catch {
    return undefined;
  }
}

export async function forgetStagedFile(batchId: string): Promise<void> {
  try {
    await run("readwrite", (s) => s.delete(batchId));
  } catch {
    /* nothing to forget */
  }
}
