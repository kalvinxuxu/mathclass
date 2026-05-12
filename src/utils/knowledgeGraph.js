const STORAGE_KEY = "math-classroom:knowledge-graph";

let _storage = null;

function getStorage() {
  if (_storage) return _storage;
  if (typeof localStorage !== "undefined") {
    _storage = localStorage;
  }
  return _storage;
}

export function getKnowledgeGraph() {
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

export function saveKnowledgeGraph(graph) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(graph));
  } catch {
    // localStorage may be unavailable in some environments
  }
}

export function updateKnowledgePointStatus(unitId, pointId, status, lessonIndex = null) {
  const graph = getKnowledgeGraph() || { units: [] };
  let unit = graph.units.find((u) => u.unitId === unitId);

  if (!unit) {
    unit = { unitId, knowledgePoints: [] };
    graph.units.push(unit);
  }

  let point = unit.knowledgePoints.find((p) => p.pointId === pointId);
  if (!point) {
    point = { pointId };
    unit.knowledgePoints.push(point);
  }

  point.status = status;
  if (lessonIndex !== null) {
    point.lessonIndex = lessonIndex;
  }

  saveKnowledgeGraph(graph);
}

export function getUnitProgress(unitId) {
  const graph = getKnowledgeGraph();
  if (!graph) return 0;

  const unit = graph.units.find((u) => u.unitId === unitId);
  if (!unit || unit.knowledgePoints.length === 0) return 0;

  const completedCount = unit.knowledgePoints.filter(
    (p) => p.status === "completed" || p.status === "skipped",
  ).length;

  return Math.round((completedCount / unit.knowledgePoints.length) * 100);
}

export function resetKnowledgeGraph() {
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