import assert from "node:assert/strict";
import test from "node:test";

import { getLessonTtsLinePath, getTtsLessonManifest, getMiniMaxTtsConfig } from "../src/services/tts.js";

test("MiniMax TTS config is loaded from environment", () => {
  const config = getMiniMaxTtsConfig();
  assert.equal(config.provider, "minimax");
  assert.equal(typeof config.hasCredentials, "boolean");
  assert.equal(config.model, "speech-2.8-hd");
  assert.equal(config.voice, "female-chengshu");
  assert.equal(config.audioFormat, "mp3");
});

test("getLessonTtsLesson manifest maps narration to MiniMax mp3 files", () => {
  const manifest = getTtsLessonManifest("fraction-meaning");
  assert.equal(manifest?.lessonId, "fraction-meaning");
  assert.equal(manifest?.lines.length, 3);
  assert.equal(manifest?.provider, "minimax");
  assert.equal(manifest?.model, "speech-2.8-hd");
  assert.equal(manifest?.voice, "female-chengshu");
  assert.equal(manifest?.lines[0].url, "/output/tts/minimax/fraction-meaning/00.mp3");
});

test("getLessonTtsLinePath zero pads file names", () => {
  const linePath = getLessonTtsLinePath("fraction-division", 4);
  assert.equal(linePath.fileName, "04.mp3");
  assert.equal(linePath.url, "/output/tts/minimax/fraction-division/04.mp3");
});
