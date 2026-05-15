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
  const conceptActions = lessons.filter(l => l.interaction?.conceptAction);

  assert.ok(conceptActions.length > 0, "should have at least one lesson with conceptAction");
  conceptActions.forEach(lesson => {
    assert.ok(typeof lesson.interaction.conceptAction === "string", "conceptAction should be string");
    assert.ok(lesson.interaction.conceptAction.length > 0, "conceptAction should not be empty");
  });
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
