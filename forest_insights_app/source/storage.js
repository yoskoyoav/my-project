// Stand-in for Claude's window.storage, kept in this browser's IndexedDB.
// Files never leave the computer, and other visitors to the site cannot see them.
const DB_NAME = 'forest-insights';
const STORE = 'library';

let dbPromise;
const openDb = () => {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = undefined; reject(req.error); };
  });
  return dbPromise;
};

const run = async (mode, action) => {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
};

export const browserStorage = {
  async list(prefix = '') {
    const keys = await run('readonly', (s) => s.getAllKeys());
    return { keys: keys.filter((k) => k.startsWith(prefix)) };
  },
  async get(key) {
    const value = await run('readonly', (s) => s.get(key));
    if (value === undefined) throw new Error('not found');
    return { key, value };
  },
  async set(key, value) {
    await run('readwrite', (s) => s.put(value, key));
    return { key, value };
  },
  async delete(key) {
    await run('readwrite', (s) => s.delete(key));
    return { key, deleted: true };
  },
};
