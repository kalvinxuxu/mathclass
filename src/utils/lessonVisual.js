/**
 * Lesson visual selection and rendering helpers
 * These are separated from main.js to allow unit testing without DOM dependencies
 */

import { renderVisual } from "./visuals.js";

/**
 * Get the active visual for a given lesson phase
 * @param {Object} options - { lesson, quiz, phase, slideIndex }
 * @returns {Object|null} visual config or null
 */
export function getActiveVisual({ lesson, quiz, phase, slideIndex }) {
  if (phase === "quiz" && quiz?.visual) {
    return quiz.visual;
  }

  if (phase === "slides" && Array.isArray(lesson.slideVisuals) && lesson.slideVisuals[slideIndex]) {
    return lesson.slideVisuals[slideIndex];
  }

  // "speaking" phase uses lesson.visual directly, not slideVisuals
  if (phase === "speaking") {
    return lesson.visual || null;
  }

  return lesson.visual || null;
}

/**
 * Render a visual block HTML string
 * @param {Object} visual - visual config
 * @param {Object} options - render options
 * @returns {string} HTML string
 */
export function renderVisualBlock(visual, options = {}) {
  if (!visual) return "";
  return `<div class="visual-container">${renderVisual(visual, options)}</div>`;
}

/**
 * Render lesson view for testing purposes
 * @param {Object} pkg - lesson package from buildLessonPackage
 * @param {Object} overrides - { phase, slideIndex, quizStepIndex, stepKey }
 * @returns {string} HTML string
 */
export function renderLessonViewForTest(pkg, overrides = {}) {
  const lesson = pkg;
  const phase = overrides.phase || "slides";
  const slideIndex = overrides.slideIndex || 0;
  const quiz = pkg.quizChain?.[overrides.quizStepIndex || 0] || pkg.quiz;

  const visual = getActiveVisual({ lesson, quiz, phase, slideIndex });
  return renderVisualBlock(visual, { stepKey: overrides.stepKey });
}