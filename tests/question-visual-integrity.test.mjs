import test from "node:test";
import assert from "node:assert/strict";
import { lessonPackages } from "../src/data/mathCourse.js";

function flattenQuestions(questionBank) {
  const out = [];
  for (const level of [1, 2, 3, 4, 5]) {
    for (const q of questionBank?.[level] || []) out.push({ ...q, level });
  }
  return out;
}

test("grade5 visual questions must have question-level visual payloads", () => {
  const failures = [];

  for (const lesson of lessonPackages) {
    const questions = flattenQuestions(lesson.questionBank);
    for (const q of questions) {
      if (!q.requiresVisual) continue;
      const hasVisual = !!q.visual || !!q.visualSpec;
      if (!hasVisual) {
        failures.push(`${lesson.id}/${q.id}: requiresVisual but missing question visual`);
      }
    }
  }

  assert.deepEqual(failures, []);
});