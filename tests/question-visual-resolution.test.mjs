import test from "node:test";
import assert from "node:assert/strict";

import { lessons } from "../src/data/mathCourse.js";
import { buildLessonPackage } from "../src/utils/classroom.js";
import { resolveQuestionVisual } from "../src/utils/questionVisual.js";
import { renderVisualBlock } from "../src/utils/lessonVisual.js";

function getQuizQuestion(lessonId, matcher) {
  const lesson = lessons.find((item) => item.id === lessonId);
  assert.ok(lesson, `lesson not found: ${lessonId}`);
  const pkg = buildLessonPackage(lesson);
  const question = pkg.quizChain.find((item) => matcher(item.prompt || item.question || ""));
  assert.ok(question, `question not found in ${lessonId}`);
  return question;
}

test("parallelogram quiz questions resolve question-level visuals", () => {
  const question = getQuizQuestion("parallelogram-area", (prompt) => prompt.includes("底是 5 厘米"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual?.domain, "geometry");
  assert.equal(visual?.sceneType, "parallelogram-area-cut");
  assert.equal(visual?.params?.base, 5);
  assert.equal(visual?.params?.height, 3);
  assert.match(renderVisualBlock(visual), /平行四边形面积图/);
});

test("set quiz questions resolve venn visuals with prompt numbers", () => {
  const question = getQuizQuestion("set-concept", (prompt) => prompt.includes("喜欢苹果"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual?.domain, "set");
  assert.equal(visual?.sceneType, "venn-two-groups");
  assert.equal(visual?.params?.sets?.[0]?.label, "苹果 10人");
  assert.equal(visual?.params?.sets?.[1]?.label, "香蕉 8人");
  assert.equal(visual?.params?.overlapLabel, "3人");
  assert.match(renderVisualBlock(visual), /集合图/);
});

test("coordinate quiz questions resolve grid visuals from ordered pairs", () => {
  const question = getQuizQuestion("coordinate-position", (prompt) => prompt.includes("(4, 5)"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual?.domain, "coordinate");
  assert.equal(visual?.sceneType, "coordinate-grid-basic");
  assert.equal(visual?.params?.points?.[0]?.x, 4);
  assert.equal(visual?.params?.points?.[0]?.y, 5);
  assert.match(renderVisualBlock(visual), /<svg/i);
});

test("line chart quiz questions infer question-level visuals when explicit config is missing", () => {
  const question = getQuizQuestion("line-chart-reading", (prompt) => prompt.includes("7月大约是多少度"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual?.domain, "lineChart");
  assert.equal(visual?.sceneType, "line-chart-reading");
  assert.equal(Array.isArray(visual?.params?.points), true);
  assert.equal(visual?.params?.points?.[2]?.x, "3月");
  assert.equal(visual?.params?.points?.[2]?.y, 18);
  assert.match(renderVisualBlock(visual), /折线统计图|<svg/i);
});

test("cuboid surface area concept questions return null when prompt lacks inferable dimensions", () => {
  const question = getQuizQuestion("cuboid-cube-surface-area", (prompt) => prompt.includes("长方体表面积的公式"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual, null);
  assert.equal(renderVisualBlock(visual), "");
});

test("cuboid volume concept questions return null when prompt lacks inferable dimensions", () => {
  const question = getQuizQuestion("cuboid-cube-volume", (prompt) => prompt.includes("长方体体积公式"));
  const visual = resolveQuestionVisual(question);

  assert.equal(visual, null);
  assert.equal(renderVisualBlock(visual), "");
});
