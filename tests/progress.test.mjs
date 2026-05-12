import assert from "node:assert/strict";
import test from "node:test";

import { clearProgress, getProgress, saveProgress, _setStorage, _resetStorage } from "../src/utils/progress.js";

function makeMockStorage() {
  const store = {};
  return {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => { store[key] = value; },
    removeItem: (key) => { delete store[key]; },
  };
}

test("getProgress returns null when no progress saved", () => {
  _setStorage(makeMockStorage());
  clearProgress();
  assert.equal(getProgress(), null);
  _resetStorage();
});

test("saveProgress and getProgress roundtrip", () => {
  _setStorage(makeMockStorage());
  clearProgress();
  saveProgress(2, "fraction-division", [0, 1, 2]);
  const progress = getProgress();

  assert.equal(progress.lastLessonIndex, 2);
  assert.equal(progress.lastLessonId, "fraction-division");
  assert.deepEqual(progress.completedLessons, [0, 1, 2]);
  assert.equal(typeof progress.completedAt, "number");
  _resetStorage();
});

test("clearProgress removes stored progress", () => {
  _setStorage(makeMockStorage());
  clearProgress();
  saveProgress(3, "some-lesson");
  clearProgress();
  assert.equal(getProgress(), null);
  _resetStorage();
});

test("saveProgress filters undefined from completedLessons", () => {
  _setStorage(makeMockStorage());
  clearProgress();
  saveProgress(1, "lesson-id", [0, undefined, 2]);
  const progress = getProgress();
  assert.deepEqual(progress.completedLessons, [0, 2]);
  _resetStorage();
});
