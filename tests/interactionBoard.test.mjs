import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import {
  createInteractionConfig,
  getInteractionTemplateLabel,
  resolveInteractionTemplate,
} from "../src/utils/interactionBoard.js";

test("resolveInteractionTemplate uses the lesson default template", () => {
  const result = resolveInteractionTemplate(lessons[0]);

  assert.equal(result.templateKey, "fraction-bar");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "分数条");
});

test("resolveInteractionTemplate accepts a manual override when allowed", () => {
  const result = resolveInteractionTemplate(lessons[0], "number-line");

  assert.equal(result.templateKey, "number-line");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "数轴");
});

test("lesson interactions are centered on concept actions", () => {
  const conceptActions = lessons.map((lesson) => lesson.interaction.conceptAction);

  assert.equal(conceptActions.length, 7);
  assert.equal(conceptActions.every((action) => typeof action === "string" && action.length > 0), true);
  assert.equal(conceptActions[3].includes("分子和分母"), true);
  assert.equal(conceptActions[5].includes("同分母"), true);
});

test("createInteractionConfig fills shared board fields", () => {
  const config = createInteractionConfig({
    kind: "problem-map",
    templateKey: "problem-map",
    prompt: "按顺序连接条件。",
    hint: "先读题，再找关系。",
    label: "两步解题",
  });

  assert.equal(config.templateKey, "problem-map");
  assert.equal(config.teacherOverrideAllowed, true);
  assert.equal(config.templateOptions.includes("general-board"), true);
});
