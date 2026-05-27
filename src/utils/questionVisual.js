/**
 * Question and slide visual resolution helpers
 * Separated from lessonVisual.js to allow question-level visual lookup
 */

import { inferQuestionVisual } from "./questionVisualInference.js";

/**
 * Resolve visual from a slide object
 * @param {Object} lesson - lesson object
 * @param {number} slideIndex - index of the slide
 * @returns {Object|null} visual config or null
 */
export function resolveSlideVisual(lesson, slideIndex) {
  const slide = Array.isArray(lesson.slides) ? lesson.slides[slideIndex] : null;
  if (slide?.visual) return slide.visual;
  if (slide?.visualSpec) return slide.visualSpec;
  if (Array.isArray(lesson.slideVisuals) && lesson.slideVisuals[slideIndex]) {
    return lesson.slideVisuals[slideIndex];
  }
  if (lesson?.visual) return lesson.visual;
  return null;
}

/**
 * Resolve visual from a question/quiz object
 * @param {Object} question - question or quiz object
 * @returns {Object|null} visual config or null
 */
export function resolveQuestionVisual(question) {
  if (question?.visual) return question.visual;
  if (question?.visualSpec) return question.visualSpec;
  return inferQuestionVisual(question);
}
