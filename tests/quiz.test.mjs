import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import { evaluateQuizSelection } from "../src/utils/quiz.js";

test("evaluateQuizSelection marks the correct option", () => {
  const result = evaluateQuizSelection(lessons[0].quiz, 0);
  assert.equal(result.correct, true);
  assert.equal(result.expectedIndex, lessons[0].quiz.answerIndex);
  assert.equal(result.feedback, lessons[0].quiz.explanation);
});

test("evaluateQuizSelection explains wrong answers", () => {
  const result = evaluateQuizSelection(lessons[1].quiz, 1);
  assert.equal(result.correct, false);
  assert.equal(result.feedback, lessons[1].quiz.retryHint);
});
