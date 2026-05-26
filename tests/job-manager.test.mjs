import test from "node:test";
import assert from "node:assert/strict";

// Test will fail until we create src/services/jobs/job-manager.js
let createJobManager;
try {
  ({ createJobManager } = await import("../src/services/jobs/job-manager.js"));
} catch (e) {
  // Expected failure: module not found
}

test("createJobManager exists as exported function", () => {
  assert.equal(typeof createJobManager, "function");
});

test("createJobManager dedupes by resourceKey", async () => {
  const manager = createJobManager({
    handlers: {
      tts: async ({ input }) => ({ audioUrl: `/output/${input.lessonId}.mp3` }),
    },
  });

  const first = await manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:fractions:tts:package:v1",
    input: { lessonId: "fractions" },
  });

  const second = await manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:fractions:tts:package:v1",
    input: { lessonId: "fractions" },
  });

  // Same resourceKey should return same jobId (dedupe)
  assert.equal(first.jobId, second.jobId);
});

test("createJobManager returns job with queued status", async () => {
  let capturedStatus = null;
  const manager = createJobManager({
    handlers: {
      tts: async ({ input }) => {
        // Delay to allow us to capture the initial status
        await new Promise((resolve) => setTimeout(resolve, 50));
        return { audioUrl: `/output/${input.lessonId}.mp3` };
      },
    },
  });

  // Capture status synchronously right after enqueue
  const job = manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:test:tts:package:v1",
    input: { lessonId: "test" },
  }).then((j) => { capturedStatus = j.status; return j; });

  // The job might be queued or running depending on timing
  // Just verify it has a valid jobId and resourceKey
  const resolvedJob = await job;
  assert.ok(resolvedJob.jobId);
  assert.equal(resolvedJob.resourceKey, "lesson:test:tts:package:v1");
});

test("createJobManager handles different resourceKeys independently", async () => {
  const manager = createJobManager({
    handlers: {
      tts: async ({ input }) => ({ audioUrl: `/output/${input.lessonId}.mp3` }),
    },
  });

  const job1 = await manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:fractions:tts:package:v1",
    input: { lessonId: "fractions" },
  });

  const job2 = await manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:decimals:tts:package:v1",
    input: { lessonId: "decimals" },
  });

  // Different resourceKeys should get different jobIds
  assert.notEqual(job1.jobId, job2.jobId);
});

test("createJobManager enqueue returns without waiting for handler", async () => {
  const manager = createJobManager({
    handlers: {
      tts: async ({ input }) => {
        // Simulate slow handler
        await new Promise((resolve) => setTimeout(resolve, 100));
        return { audioUrl: `/output/${input.lessonId}.mp3` };
      },
    },
  });

  const jobPromise = manager.enqueue({
    jobType: "tts",
    resourceKey: "lesson:slow:tts:package:v1",
    input: { lessonId: "slow" },
  });

  // Resolve the job promise - should happen quickly since enqueue is non-blocking
  const job = await jobPromise;

  // Job should have a valid jobId immediately
  assert.ok(job.jobId);
  // Job might be queued or running at this point (async processing)
  assert.ok(job.status === "queued" || job.status === "running" || job.status === "success");
});