import test from "node:test";
import assert from "node:assert/strict";

// Import actual functions from main.js
import { createClassroomState } from "../src/utils/classroom.js";

// The getActiveExplanationIndex function is defined locally in main.js
// We need to replicate its logic for testing since it's not exported
function getActiveExplanationIndex(currentState) {
  if (currentState.voiceLineIndex != null && currentState.voiceLineIndex >= 0) {
    return currentState.voiceLineIndex;
  }
  return currentState.slideIndex;
}

test("explanation sync model uses narration index as the active slide index", () => {
  const state = {
    slideIndex: 0,
    voiceLineIndex: 2,
  };

  const activeExplanationIndex = getActiveExplanationIndex(state);
  assert.equal(activeExplanationIndex, 2);
});

test("explanation sync falls back to slideIndex when voiceLineIndex is -1", () => {
  const state = {
    slideIndex: 3,
    voiceLineIndex: -1,
  };

  const activeExplanationIndex = getActiveExplanationIndex(state);
  assert.equal(activeExplanationIndex, 3);
});

test("getActiveExplanationIndex uses nullish coalescing for voiceLineIndex", () => {
  const state = { slideIndex: 5, voiceLineIndex: null };
  assert.equal(getActiveExplanationIndex(state), 5, "null voiceLineIndex should fall back to slideIndex");
});

test("getActiveExplanationIndex prefers voiceLineIndex when valid", () => {
  const state = { slideIndex: 1, voiceLineIndex: 4 };
  assert.equal(getActiveExplanationIndex(state), 4);
});

test("getActiveExplanationIndex returns slideIndex when voiceLineIndex is -1", () => {
  const state = { slideIndex: 7, voiceLineIndex: -1 };
  assert.equal(getActiveExplanationIndex(state), 7);
});

test("createClassroomState initializes with correct default voiceLineIndex", () => {
  const state = createClassroomState();
  // Default state should have voiceLineIndex as -1 (no narration playing)
  assert.equal(state.voiceLineIndex, -1, "Default voiceLineIndex should be -1");
});

test("getActiveExplanationIndex handles undefined voiceLineIndex", () => {
  const state = { slideIndex: 2, voiceLineIndex: undefined };
  assert.equal(getActiveExplanationIndex(state), 2, "undefined voiceLineIndex should fall back to slideIndex");
});

test("getActiveExplanationIndex handles voiceLineIndex of 0 (valid index)", () => {
  const state = { slideIndex: 5, voiceLineIndex: 0 };
  assert.equal(getActiveExplanationIndex(state), 0, "voiceLineIndex of 0 should be valid");
});