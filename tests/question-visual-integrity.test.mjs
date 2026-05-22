import test from "node:test";
import assert from "node:assert/strict";
import { curriculum, lessonPackages } from "../src/data/mathCourse.js";

function flattenQuestions(questionBank) {
  const out = [];
  for (const level of [1, 2, 3, 4, 5]) {
    for (const q of questionBank?.[level] || []) out.push({ ...q, level });
  }
  return out;
}

test("high-risk grade5 lessons expose per-question visuals for every visual-dependent item", () => {
  const targetIds = [
    "triangle-area",
    "trapezoid-area",
    "viewing-front-side",
    "viewing-three-view",
    "cuboid-cube-surface-area",
    "cuboid-cube-volume",
    "rotation",
    "line-chart-reading",
    "line-chart-application",
  ];

  const allLessons = lessonPackages;
  const failures = [];

  for (const id of targetIds) {
    const lesson = allLessons.find((l) => l.id === id);
    if (!lesson) {
      failures.push(`${id}: lesson not found in curriculum`);
      continue;
    }
    for (const q of flattenQuestions(lesson.questionBank)) {
      if (q.requiresVisual && !q.visual && !q.visualSpec) {
        failures.push(`${id}/${q.id}`);
      }
    }
  }

  assert.deepEqual(failures, []);
});