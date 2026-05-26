import test from "node:test";
import assert from "node:assert/strict";

// Test will fail until we create src/services/jobs/workers/tts-worker.js
let runTtsJob;
try {
  ({ runTtsJob } = await import("../src/services/jobs/workers/tts-worker.js"));
} catch (e) {
  // Expected failure: module not found
}

test("runTtsJob exists as exported function", () => {
  assert.equal(typeof runTtsJob, "function");
});

test("runTtsJob returns manifest metadata structure", async () => {
  const result = await runTtsJob({
    input: { lessonId: "fraction-meaning" },
  });

  // Should return an object with lessonId and lines array
  assert.ok(typeof result === 'object', "Should return an object");
  assert.ok(typeof result.lessonId === 'string', "Should have lessonId string");
  assert.ok(Array.isArray(result.lines), "Should have lines array");
  assert.equal(result.lessonId, "fraction-meaning");
});
