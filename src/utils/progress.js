const STORAGE_KEY = "math-classroom:progress";

let _storage = null;

function getStorage() {
  if (_storage) return _storage;
  if (typeof localStorage !== "undefined") {
    _storage = localStorage;
  }
  return _storage;
}

export function getProgress() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveProgress(lessonIndex, lessonId, completedLessons = []) {
  const storage = getStorage();
  if (!storage) return;
  const record = {
    lastLessonIndex: lessonIndex,
    lastLessonId: lessonId,
    completedAt: Date.now(),
    completedLessons: completedLessons.filter((id) => id !== undefined),
  };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // localStorage may be unavailable in some environments
  }
}

export function clearProgress() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function _setStorage(storageImpl) {
  _storage = storageImpl;
}

export function _resetStorage() {
  _storage = null;
}
