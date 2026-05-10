import assert from "node:assert/strict";
import test from "node:test";

import { getLessonTtsLinePath, getTtsLessonManifest } from "../src/services/tts.js";

test("getLessonTtsLesson manifest maps narration to wav files", () => {
  const manifest = getTtsLessonManifest("fractions-meaning");
  assert.equal(manifest?.lessonId, "fractions-meaning");
  assert.equal(manifest?.lines.length, 3);
  assert.equal(manifest?.lines[0].url, "/output/tts/fractions-meaning/00.wav");
});

test("getLessonTtsLinePath zero pads file names", () => {
  const linePath = getLessonTtsLinePath("decimal-meaning", 4);
  assert.equal(linePath.fileName, "04.wav");
  assert.equal(linePath.url, "/output/tts/decimal-meaning/04.wav");
});
