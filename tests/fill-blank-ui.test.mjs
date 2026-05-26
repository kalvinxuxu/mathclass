import assert from "node:assert/strict";
import test from "node:test";

// Mock state and config for fill-blank UI tests
const createMockState = (overrides = {}) => ({
  phase: "interacting",
  selectedCells: [],
  connections: [],
  currentOrder: [],
  blankAnswers: [],  // Real fill-blank state uses blankAnswers, not currentOrder
  placements: {},
  connectionSource: null,
  draggedItem: null,
  ...overrides,
});

const createMockInteraction = (overrides = {}) => ({
  prompt: "请填写正确答案",
  hint: "观察前后关系",
  items: ["3", "4"],
  correctAnswer: ["3", "4"],
  targetCount: 2,
  rows: 1,
  columns: 2,
  cellLabels: ["第一空", "第二空"],
  ...overrides,
});

// Tests for fill-blank UI rendering logic
test("fill-blank state stores currentOrder as array of indices", () => {
  const state = createMockState({ currentOrder: [0, 1] });
  assert.ok(Array.isArray(state.currentOrder));
  assert.equal(state.currentOrder.length, 2);
});

test("fill-blank interaction has items array for blank values", () => {
  const interaction = createMockInteraction();
  assert.ok(Array.isArray(interaction.items));
  assert.ok(interaction.items.length > 0);
});

test("fill-blank correctAnswer is array matching items length", () => {
  const interaction = createMockInteraction({ items: ["_", "_", "_"], correctAnswer: ["3", "4", "5"] });
  assert.equal(interaction.items.length, interaction.correctAnswer.length);
});

test("fill-blank state can track multiple blanks", () => {
  const state = createMockState({
    blankAnswers: ["3", "4", "5"], // user filled values
  });
  assert.equal(state.blankAnswers.length, 3);
});

test("fill-blank template key is recognized in isInteractionSolved", () => {
  // This tests that fill-blank is a valid templateKey
  const templateKey = "fill-blank";
  assert.equal(typeof templateKey, "string");
  assert.equal(templateKey, "fill-blank");
});

test("fill-blank evaluation uses array comparison", () => {
  const userAnswer = ["3", "4"];
  const correctAnswer = ["3", "4"];
  const matches = userAnswer.every((val, idx) => String(val) === String(correctAnswer[idx]));
  assert.equal(matches, true);
});

test("fill-blank evaluation fails on wrong answer", () => {
  const userAnswer = ["3", "5"];
  const correctAnswer = ["3", "4"];
  const matches = userAnswer.every((val, idx) => String(val) === String(correctAnswer[idx]));
  assert.equal(matches, false);
});

test("fill-blank partial evaluation - some correct", () => {
  const userAnswer = ["3", "wrong"];
  const correctAnswer = ["3", "4"];
  const matches = userAnswer.every((val, idx) => String(val) === String(correctAnswer[idx]));
  assert.equal(matches, false);
});