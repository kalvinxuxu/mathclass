import test from "node:test";
import assert from "node:assert/strict";

test("mathCourse exposes intact viewing lesson banks", async () => {
  const { lessons } = await import("../src/data/mathCourse.js");

  const lessonIds = new Set(lessons.map((lesson) => lesson.id));

  assert.equal(lessonIds.has("viewing-front-side"), true);
  assert.equal(lessonIds.has("viewing-three-view"), true);
  assert.equal(lessonIds.has("viewing-application"), true);
});
