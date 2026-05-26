import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateConnection,
  evaluateSorting,
  evaluateDragDrop,
  gradeExercise,
  getRecommendedInteractionType,
  isInteractionSolved,
  INTERACTION_TYPES,
} from "../src/utils/exercise.js";

test("INTERACTION_TYPES contains FILL_BLANK", () => {
  assert.equal(INTERACTION_TYPES.FILL_BLANK, "fill-blank");
});

test("gradeExercise grades fill-blank exercise with correct answer", () => {
  const exercise = {
    interactionType: "fill-blank",
    correctAnswer: ["3", "4"],
    feedback: { correct: "回答正确", incorrect: "再试一次" },
  };
  const userAnswer = ["3", "4"];
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, true);
});

test("gradeExercise grades fill-blank exercise with wrong answer", () => {
  const exercise = {
    interactionType: "fill-blank",
    correctAnswer: ["3", "4"],
    feedback: { correct: "回答正确", incorrect: "再试一次" },
  };
  const userAnswer = ["3", "5"];
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, false);
  assert.equal(result.feedback, "再试一次");
});

test("isInteractionSolved returns true for solved fill-blank with blankAnswers", () => {
  const state = { blankAnswers: ["3", "4"] };
  const interaction = { templateKey: "fill-blank", correctAnswer: ["3", "4"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

test("isInteractionSolved returns false for unsolved fill-blank with blankAnswers", () => {
  const state = { blankAnswers: ["3", "5"] };
  const interaction = { templateKey: "fill-blank", correctAnswer: ["3", "4"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

// Anti-regression: empty answers should NOT pass
test("isInteractionSolved returns false for empty fill-blank answers", () => {
  const state = { blankAnswers: ["", ""] };
  const interaction = { templateKey: "fill-blank", correctAnswer: ["3", "4"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

// Anti-regression: wrong answers should NOT pass
test("isInteractionSolved returns false for wrong fill-blank answers", () => {
  const state = { blankAnswers: ["wrong-1", "wrong-2"] };
  const interaction = { templateKey: "fill-blank", correctAnswer: ["3", "4"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

// Anti-regression: partial wrong answers should NOT pass
test("isInteractionSolved returns false for partially correct fill-blank", () => {
  const state = { blankAnswers: ["3", "wrong"] };
  const interaction = { templateKey: "fill-blank", correctAnswer: ["3", "4"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

// Legacy test - should still pass for sorting using currentOrder
test("isInteractionSolved returns true for solved sorting with currentOrder", () => {
  const state = { currentOrder: ["A", "B", "C"] };
  const interaction = { templateKey: "sorting", correctAnswer: ["A", "B", "C"] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

// Knowledge point mapping tests - now using reduced interaction policy

test("getRecommendedInteractionType returns single-choice for fraction-division (standard)", () => {
  const type = getRecommendedInteractionType("fraction-division");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for decimal-times-integer (standard)", () => {
  const type = getRecommendedInteractionType("decimal-times-integer");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for decimal-times-decimal (standard)", () => {
  const type = getRecommendedInteractionType("decimal-times-decimal");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for fraction-reduction (standard)", () => {
  const type = getRecommendedInteractionType("fraction-reduction");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for fraction-decimal-conversion (standard)", () => {
  const type = getRecommendedInteractionType("fraction-decimal-conversion");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for common-denominator (standard)", () => {
  const type = getRecommendedInteractionType("common-denominator");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for equation-application (standard)", () => {
  const type = getRecommendedInteractionType("equation-application");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for equation-concept (standard)", () => {
  const type = getRecommendedInteractionType("equation-concept");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for solve-simple-equation (standard)", () => {
  const type = getRecommendedInteractionType("solve-simple-equation");
  assert.equal(type, "single-choice");
});