import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLessonsForCurriculum,
  getCurriculumFull,
  isCurriculumAvailable,
} from "../src/data/curricula.js";

test("grade5 volume1 is available and loads curriculum lessons", async () => {
  assert.equal(isCurriculumAvailable("grade5-volume1"), true);

  const curriculum = await getCurriculumFull("grade5-volume1");
  assert.equal(curriculum.id, "renjiao-grade5-volume1");
  assert.equal(curriculum.volume, "上册");
  assert.equal(curriculum.units.length > 0, true);

  const lessons = await buildLessonsForCurriculum("grade5-volume1");
  assert.equal(lessons.length > 0, true);
  assert.equal(lessons[0].curriculumId, "renjiao-grade5-volume1");
});
