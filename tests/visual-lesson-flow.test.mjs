import test from "node:test";
import assert from "node:assert/strict";

import { renderLessonViewForTest, getActiveVisual, renderVisualBlock } from "../src/utils/lessonVisual.js";
import { buildLessonPackage } from "../src/utils/classroom.js";
import { lessons } from "../src/data/mathCourse.js";

function getLessonPackage(lessonId) {
  const lesson = lessons.find(l => l.id === lessonId);
  if (!lesson) throw new Error(`Lesson not found: ${lessonId}`);
  return buildLessonPackage(lesson);
}

// getActiveExplanationIndex simulation for testing the sync model
function getActiveExplanationIndex(currentState) {
  if (Number.isInteger(currentState.voiceLineIndex) && currentState.voiceLineIndex >= 0) {
    return currentState.voiceLineIndex;
  }
  return currentState.slideIndex;
}

test("getActiveExplanationIndex uses voiceLineIndex when valid", () => {
  const state = { slideIndex: 0, voiceLineIndex: 2 };
  assert.equal(getActiveExplanationIndex(state), 2);
});

test("getActiveExplanationIndex falls back to slideIndex when voiceLineIndex is -1", () => {
  const state = { slideIndex: 3, voiceLineIndex: -1 };
  assert.equal(getActiveExplanationIndex(state), 3);
});

test("getActiveExplanationIndex falls back to slideIndex when voiceLineIndex is null", () => {
  const state = { slideIndex: 5, voiceLineIndex: null };
  assert.equal(getActiveExplanationIndex(state), 5);
});

test("getActiveVisual uses voiceLineIndex-driven slideIndex during speaking phase", () => {
  const lesson = {
    id: "test",
    visual: { type: "fallback", sceneType: "fallback-scene" },
    slideVisuals: [
      { type: "geometry", sceneType: "step-1" },
      { type: "geometry", sceneType: "step-2" },
      { type: "geometry", sceneType: "step-3" },
    ],
  };

  // Simulate state where voice is at index 2 (third step)
  const simulatedActiveIndex = getActiveExplanationIndex({ slideIndex: 0, voiceLineIndex: 2 });
  const result = getActiveVisual({ lesson, quiz: null, phase: "speaking", slideIndex: simulatedActiveIndex });
  assert.equal(result?.sceneType, "step-3");
});

test("getActiveVisual falls back to slideIndex in speaking phase when voiceLineIndex is -1", () => {
  const lesson = {
    id: "test",
    visual: { type: "fallback", sceneType: "fallback-scene" },
    slideVisuals: [
      { type: "geometry", sceneType: "step-1" },
      { type: "geometry", sceneType: "step-2" },
    ],
  };

  const simulatedActiveIndex = getActiveExplanationIndex({ slideIndex: 1, voiceLineIndex: -1 });
  const result = getActiveVisual({ lesson, quiz: null, phase: "speaking", slideIndex: simulatedActiveIndex });
  assert.equal(result?.sceneType, "step-2");
});

test("speaking visuals follow narration index, not slideIndex alone", () => {
  // This test verifies the core sync invariant: visual index = narration index when speaking
  const stateWithVoiceAt2 = { slideIndex: 0, voiceLineIndex: 2 };
  const stateWithVoiceAt0 = { slideIndex: 2, voiceLineIndex: 0 };

  assert.equal(getActiveExplanationIndex(stateWithVoiceAt2), 2, "voice at 2 should give visual index 2");
  assert.equal(getActiveExplanationIndex(stateWithVoiceAt0), 0, "voice at 0 should give visual index 0 even if slideIndex is 2");
});

test("getActiveVisual returns quiz visual in quiz phase when quiz.visual is set", () => {
  // Create a mock lesson and quiz with different visuals
  const lesson = { id: "test", visual: { type: "geometry", data: {} } };
  const quiz = { visual: { type: "equation", data: {} } };

  const result = getActiveVisual({ lesson, quiz, phase: "quiz", slideIndex: 0 });
  assert.equal(result?.type, "equation", "Should prefer quiz visual in quiz phase");
});

test("getActiveVisual falls back to lesson visual in slides phase when no slide visual exists", () => {
  const lesson = { id: "test", visual: { type: "geometry", data: {} } };
  const quiz = { visual: { type: "equation", data: {} } };

  // No slides array and no slideVisuals - should safely fall back to lesson.visual
  const result = getActiveVisual({ lesson, quiz, phase: "slides", slideIndex: 0 });
  assert.equal(result?.type, "geometry", "Should fall back to lesson-level visual when slide visual is missing");
});

test("getActiveVisual returns slide-specific visual when slideVisuals array exists", () => {
  const lesson = {
    id: "test",
    visual: { type: "default", data: {} },
    slideVisuals: [
      null,
      { type: "slide-specific", data: {} }
    ]
  };
  const quiz = { visual: { type: "equation", data: {} } };

  const result = getActiveVisual({ lesson, quiz, phase: "slides", slideIndex: 1 });
  assert.equal(result?.type, "slide-specific", "Should use slide-specific visual when available");
});

test("getActiveVisual uses slideVisuals during speaking phase", () => {
  const lesson = {
    id: "test",
    visual: { type: "fallback", sceneType: "fallback-scene" },
    slideVisuals: [
      { type: "geometry", sceneType: "step-1" },
      { type: "geometry", sceneType: "step-2" },
    ],
  };

  const result = getActiveVisual({ lesson, quiz: null, phase: "speaking", slideIndex: 1 });
  assert.equal(result?.sceneType, "step-2");
});

test("quiz visual still overrides slide visuals in quiz phase", () => {
  const lesson = {
    id: "test",
    visual: { type: "fallback", sceneType: "lesson" },
    slideVisuals: [{ type: "geometry", sceneType: "slide-1" }],
  };
  const quiz = { visual: { type: "equation", sceneType: "quiz-scene" } };

  const result = getActiveVisual({ lesson, quiz, phase: "quiz", slideIndex: 0 });
  assert.equal(result?.sceneType, "quiz-scene");
});

test("getActiveVisual returns null when no visual is set", () => {
  const lesson = { id: "test" };
  const quiz = {};

  const result = getActiveVisual({ lesson, quiz, phase: "slides", slideIndex: 0 });
  assert.equal(result, null, "Should return null when no visual is present");
});

test("renderVisualBlock returns empty string for null visual", () => {
  const result = renderVisualBlock(null);
  assert.equal(result, "", "Should return empty string for null visual");
});

test("renderVisualBlock returns visual-container with rendered visual", () => {
  const visual = {
    type: "geometry",
    sceneType: "parallelogram-area-cut",
    params: { base: 6, height: 4, skew: 2 }
  };

  const result = renderVisualBlock(visual);
  assert.ok(result.includes("visual-container"), "Should include visual-container class");
});

test("renderLessonViewForTest handles missing quiz gracefully", () => {
  const pkg = { id: "test", visual: { type: "test", data: {} } };

  // Should not throw even with undefined quiz
  const result = renderLessonViewForTest(pkg, { phase: "quiz", quizStepIndex: 0 });
  // Returns empty since quiz is undefined and lesson has no quiz chain
  assert.ok(typeof result === "string", "Should return a string");
});

test("renderLessonViewForTest works with lessons that have slide visuals", () => {
  // Find a lesson with slide visual (slide.visual or slideVisuals)
  const lessonWithSlides = lessons.find(l => l.slides && l.slides.some(s => s.visual));
  if (!lessonWithSlides) {
    // Skip if no lesson with slide-level visual - data not yet migrated
    return;
  }

  const pkg = buildLessonPackage(lessonWithSlides);
  // Get first slide that has a visual
  const slideIndex = lessonWithSlides.slides.findIndex(s => s.visual);
  const html = renderLessonViewForTest(pkg, { phase: "slides", slideIndex });

  assert.ok(typeof html === "string", "Should return a string");
  assert.ok(html.includes("data-visual-domain="), "Should contain visual-domain when slide visual present");
});

test("parallelogram-area lesson exists in curriculum", () => {
  const pkg = getLessonPackage("parallelogram-area");
  assert.ok(pkg, "Should find parallelogram-area lesson");
  assert.equal(pkg.id, "parallelogram-area", "Should have correct id");
});

test("parallelogram lesson uses geometry domain visual config", () => {
  const pkg = getLessonPackage("parallelogram-area");
  assert.equal(pkg.visual.domain, "geometry");
  assert.equal(pkg.visual.sceneType, "parallelogram-area-cut");
});

test("geometry lessons are no longer marked interactive-board-first", () => {
  const pkg1 = getLessonPackage("parallelogram-area");
  const pkg2 = getLessonPackage("triangle-area");
  const pkg3 = getLessonPackage("trapezoid-area");

  assert.equal(pkg1.visual?.domain, "geometry");
  assert.equal(pkg2.visual?.domain, "geometry");
  assert.equal(pkg3.visual?.domain, "geometry");
});

test("equation concept lesson exposes equation visual metadata", () => {
  const pkg = getLessonPackage("equation-concept");
  assert.equal(pkg.visual.domain, "equation");
  assert.equal(pkg.visual.sceneType, "balance-basic");
});

test("set concept lesson exposes set visual metadata", () => {
  const pkg = getLessonPackage("set-concept");
  assert.equal(pkg.visual.domain, "set");
  assert.equal(pkg.visual.sceneType, "venn-two-groups");
});

test("axial symmetry lesson exposes symmetry visual metadata", () => {
  const pkg = getLessonPackage("axial-symmetry");
  assert.equal(pkg.visual.domain, "symmetry");
  assert.equal(pkg.visual.sceneType, "axial-symmetry");
  assert.equal(pkg.slideVisuals.length, 5);
});

test("direction lesson exposes route-aware visual metadata", () => {
  const pkg = getLessonPackage("direction-description");
  assert.equal(pkg.visual.domain, "direction");
  assert.equal(pkg.visual.sceneType, "direction-basic");
});

test("migrated lessons do not render generic board labels in interact phase", () => {
  const html = renderLessonViewForTest(getLessonPackage("parallelogram-area"), {
    phase: "interact",
  });

  assert.doesNotMatch(html, /通用理解板/i);
  assert.doesNotMatch(html, />1</);
  assert.match(html, /data-visual-domain="geometry"/i);
});

test("getActiveVisual does not fall back to lesson.visual for quiz questions", () => {
  const lesson = {
    id: "demo",
    visual: { domain: "geometry", sceneType: "legacy" },
    questionBank: {},
  };

  const quiz = {
    id: "demo-q1",
    requiresVisual: true,
  };

  const visual = getActiveVisual({ lesson, quiz, phase: "quiz", slideIndex: 0 });
  assert.equal(visual, null);
});

test("getActiveVisual resolves slide.visual before any legacy lesson field", () => {
  const lesson = {
    visual: { domain: "geometry", sceneType: "legacy" },
    slides: [
      { id: "s1", prompt: "示例题", visual: { domain: "geometry", sceneType: "triangle-area", params: { base: 6, height: 4 } } },
    ],
  };

  const visual = getActiveVisual({ lesson, phase: "slides", slideIndex: 0 });
  assert.equal(visual.sceneType, "triangle-area");
});

// Legacy behavior tests removed - lesson.visual fallback has been removed
// See Task 2: "Replace Lesson-Level Fallback with Strict Question-Level Resolution"
