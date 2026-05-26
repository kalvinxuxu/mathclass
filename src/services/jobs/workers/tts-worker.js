/**
 * TTS Job Worker
 *
 * Wraps the TTS service as a job worker compatible with the job manager.
 */

import { getTtsLessonManifest } from "../../tts.js";

/**
 * Run a TTS job for a lesson
 * @param {Object} params
 * @param {Object} params.input - Job input { lessonId }
 * @returns {Promise<Object>} TTS resource manifest
 */
export async function runTtsJob({ input }) {
  const { lessonId } = input;

  const manifest = getTtsLessonManifest(lessonId);
  if (!manifest) {
    throw new Error(`Lesson not found: ${lessonId}`);
  }

  return {
    lessonId: manifest.lessonId,
    provider: "minimax",
    title: manifest.title,
    model: manifest.model,
    voice: manifest.voice,
    lines: manifest.lines,
  };
}