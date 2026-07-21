// マイライブラリ（端末内保存, F19）。localStorage に保存する。
// item 形状: { id, name, kind: "chord"|"progression", data, savedAt }
//  - chord data:       { root, mode, chordType, scaleType, customIv, bass }
//  - progression data: [{ root, chordType, bass, iv }]

const LIB_KEY = "usefret.library.v1";

let idCounter = 0;
export function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  idCounter += 1;
  return `id-${idCounter}-${Date.now?.() ?? 0}`;
}

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIB_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLibrary(items) {
  try {
    localStorage.setItem(LIB_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function addLibraryItem(item) {
  const next = [item, ...loadLibrary()];
  saveLibrary(next);
  return next;
}

export function removeLibraryItem(id) {
  const next = loadLibrary().filter(i => i.id !== id);
  saveLibrary(next);
  return next;
}
