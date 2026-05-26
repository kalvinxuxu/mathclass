import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateConnection,
  evaluateSorting,
  evaluateDragDrop,
  gradeExercise,
  getInteractionPolicy,
  shouldUseInteractiveBoard,
  getRecommendedInteractionType,
  isInteractionSolved,
} from "../src/utils/exercise.js";

test("evaluateConnection returns correct true when all pairs match", () => {
  const connections = [[0, 1], [2, 3]];
  const correctPairs = [[0, 1], [2, 3]];
  const result = evaluateConnection(connections, correctPairs);
  assert.equal(result.correct, true);
});

test("evaluateConnection returns correct true when pairs are reversed", () => {
  const connections = [[1, 0], [3, 2]];
  const correctPairs = [[0, 1], [2, 3]];
  const result = evaluateConnection(connections, correctPairs);
  assert.equal(result.correct, true);
});

test("evaluateConnection returns correct false when pairs count differs", () => {
  const connections = [[0, 1]];
  const correctPairs = [[0, 1], [2, 3]];
  const result = evaluateConnection(connections, correctPairs);
  assert.equal(result.correct, false);
});

test("evaluateConnection returns correct false when wrong pair exists", () => {
  const connections = [[0, 1], [2, 4]];
  const correctPairs = [[0, 1], [2, 3]];
  const result = evaluateConnection(connections, correctPairs);
  assert.equal(result.correct, false);
});

test("evaluateSorting returns correct true when order matches", () => {
  const currentOrder = [3, 1, 4, 2];
  const correctOrder = [3, 1, 4, 2];
  const result = evaluateSorting(currentOrder, correctOrder);
  assert.equal(result.correct, true);
});

test("evaluateSorting returns correct false when order differs", () => {
  const currentOrder = [3, 2, 4, 1];
  const correctOrder = [3, 1, 4, 2];
  const result = evaluateSorting(currentOrder, correctOrder);
  assert.equal(result.correct, false);
});

test("evaluateSorting returns correct false when length differs", () => {
  const currentOrder = [3, 1, 4];
  const correctOrder = [3, 1, 4, 2];
  const result = evaluateSorting(currentOrder, correctOrder);
  assert.equal(result.correct, false);
});

test("evaluateDragDrop returns correct true when all placements match", () => {
  const placements = { 0: 1, 1: 2, 2: 0 };
  const correctMapping = [1, 2, 0];
  const result = evaluateDragDrop(placements, correctMapping);
  assert.equal(result.correct, true);
});

test("evaluateDragDrop returns correct false when placement differs", () => {
  const placements = { 0: 1, 1: 2, 2: 1 };
  const correctMapping = [1, 2, 0];
  const result = evaluateDragDrop(placements, correctMapping);
  assert.equal(result.correct, false);
});

test("evaluateDragDrop returns correct false when missing placement", () => {
  const placements = { 0: 1, 1: 2 };
  const correctMapping = [1, 2, 0];
  const result = evaluateDragDrop(placements, correctMapping);
  assert.equal(result.correct, false);
});

test("gradeExercise grades single-choice exercise", () => {
  const exercise = {
    interactionType: "single-choice",
    correctAnswer: 2,
    feedback: { correct: "回答正确", incorrect: "再试一次" },
  };
  const userAnswer = 2;
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, true);
});

test("gradeExercise grades connection exercise", () => {
  const exercise = {
    interactionType: "connection",
    correctAnswer: [[0, 1], [2, 3]],
    feedback: { correct: "匹配正确", incorrect: "重新连线" },
  };
  const userAnswer = [[1, 0], [3, 2]];
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, true);
});

test("gradeExercise grades sorting exercise", () => {
  const exercise = {
    interactionType: "sorting",
    correctAnswer: [3, 1, 4, 2],
    feedback: { correct: "排序正确", incorrect: "重新排序" },
  };
  const userAnswer = [3, 1, 4, 2];
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, true);
});

test("gradeExercise grades drag-drop exercise", () => {
  const exercise = {
    interactionType: "drag-drop",
    correctAnswer: [1, 2, 0],
    feedback: { correct: "放置正确", incorrect: "重新放置" },
  };
  const userAnswer = { 0: 1, 1: 2, 2: 0 };
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, true);
});

test("gradeExercise returns incorrect feedback when wrong", () => {
  const exercise = {
    interactionType: "single-choice",
    correctAnswer: 2,
    feedback: { correct: "回答正确", incorrect: "再试一次" },
  };
  const userAnswer = 0;
  const result = gradeExercise(exercise, userAnswer);
  assert.equal(result.correct, false);
  assert.equal(result.feedback, "再试一次");
});

test("getRecommendedInteractionType returns fraction-bar for fraction-meaning", () => {
  const type = getRecommendedInteractionType("fraction-meaning");
  assert.equal(type, "fraction-bar");
});

test("getRecommendedInteractionType returns single-choice for unknown mapping", () => {
  const type = getRecommendedInteractionType("concept-matching");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for unknown calculation-steps", () => {
  const type = getRecommendedInteractionType("calculation-steps");
  assert.equal(type, "single-choice");
});

test("getRecommendedInteractionType returns single-choice for unknown position-direction", () => {
  const type = getRecommendedInteractionType("position-direction");
  assert.equal(type, "single-choice");
});

test("isInteractionSolved returns true for solved connection", () => {
  const state = { connections: [[0, 1], [2, 3]] };
  const interaction = { templateKey: "connection", correctAnswer: [[0, 1], [2, 3]] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

test("isInteractionSolved returns false for unsolved connection", () => {
  const state = { connections: [[0, 1]] };
  const interaction = { templateKey: "connection", correctAnswer: [[0, 1], [2, 3]] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

test("isInteractionSolved returns true for solved sorting", () => {
  const state = { currentOrder: [3, 1, 4, 2] };
  const interaction = { templateKey: "sorting", correctAnswer: [3, 1, 4, 2] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

test("isInteractionSolved returns false for unsolved sorting", () => {
  const state = { currentOrder: [3, 2, 4, 1] };
  const interaction = { templateKey: "sorting", correctAnswer: [3, 1, 4, 2] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

test("isInteractionSolved returns true for solved drag-drop", () => {
  const state = { placements: { 0: 1, 1: 2, 2: 0 } };
  const interaction = { templateKey: "drag-drop", correctAnswer: [1, 2, 0] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

test("isInteractionSolved returns false for unsolved drag-drop", () => {
  const state = { placements: { 0: 1, 1: 2, 2: 1 } };
  const interaction = { templateKey: "drag-drop", correctAnswer: [1, 2, 0] };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

test("isInteractionSolved returns true for solved grid-select", () => {
  const state = { selectedCells: [0, 1] };
  const interaction = { templateKey: "number-line", targetCount: 2 };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, true);
});

test("isInteractionSolved returns false for unsolved grid-select", () => {
  const state = { selectedCells: [0] };
  const interaction = { templateKey: "fraction-bar", targetCount: 2 };
  const solved = isInteractionSolved(state, interaction);
  assert.equal(solved, false);
});

test("probability concept is standard-first and should not use interactive board", () => {
  const policy = getInteractionPolicy("probability-concept");
  assert.equal(policy.mode, "standard");
  assert.equal(shouldUseInteractiveBoard("probability-concept"), false);
});

test("fraction meaning stays interactive because fraction-bar is concept-matched", () => {
  const policy = getInteractionPolicy("fraction-meaning");
  assert.equal(policy.mode, "interactive");
  assert.equal(policy.templateKey, "fraction-bar");
  assert.equal(shouldUseInteractiveBoard("fraction-meaning"), true);
});

test("direction and distance is standard-first until dedicated dynamic visuals exist", () => {
  const policy = getInteractionPolicy("direction-and-distance");
  assert.equal(policy.mode, "standard");
  assert.equal(shouldUseInteractiveBoard("direction-and-distance"), false);
});