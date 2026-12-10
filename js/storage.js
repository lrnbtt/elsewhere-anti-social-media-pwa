const DB_NAME = "elsewhere-world";
const DB_VERSION = 1;
const STORE = "save";

const DEFAULT_SAVE = {
  schemaVersion: 1,
  player: { firstVisit: null, lastVisit: null },
  world: { location: "clearing", seasonOverride: "auto" },
  companion: { name: "Mochi", currentState: "idle", visits: 0 },
  discoveries: [],
  interactions: {},
  settings: { reducedMotion: false, sound: false }
};

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return resolve(null);
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let dbPromise;
async function getDB() {
  if (!dbPromise) dbPromise = openDatabase();
  return dbPromise;
}

export async function loadSave() {
  try {
    const db = await getDB();
    if (!db) return readFallback();
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get("main");
      request.onsuccess = () => resolve(request.result || structuredClone(DEFAULT_SAVE));
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn("Could not load IndexedDB save; using local fallback.", error);
    return readFallback();
  }
}

function readFallback() {
  try { return { ...structuredClone(DEFAULT_SAVE), ...JSON.parse(localStorage.getItem("elsewhere-save") || "{}") }; }
  catch { return structuredClone(DEFAULT_SAVE); }
}

export async function saveGame(state) {
  try {
    const db = await getDB();
    if (!db) { localStorage.setItem("elsewhere-save", JSON.stringify(state)); return; }
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(state, "main");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (error) {
    console.warn("IndexedDB save failed; using local fallback.", error);
    localStorage.setItem("elsewhere-save", JSON.stringify(state));
  }
}

export async function clearSave() {
  const db = await getDB();
  if (db) await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete("main");
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  localStorage.removeItem("elsewhere-save");
}

export function exportSave(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "elsewhere-world-backup.json"; a.click();
  URL.revokeObjectURL(url);
}
