import test from "node:test";
import assert from "node:assert/strict";

// Test fetchServerNarrationPackage directly (it doesn't depend on Audio/Web Audio API)
test("fetchServerNarrationPackage uses resource-first API", async () => {
  const calls = [];
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.includes("/api/resources/tts/lesson/")) {
      return {
        ok: true,
        status: 202,
        json: async () => ({
          jobId: "job-test-123",
          status: "pending",
          resourceKey: "tts:lesson:fraction-meaning",
        }),
      };
    }
    if (url.includes("/api/jobs/job-test-123")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: "completed",
          result: {
            lessonId: "fraction-meaning",
            provider: "minimax",
            lines: [
              { index: 0, text: "第一句", url: "/audio/0.mp3" },
            ],
          },
        }),
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    const { fetchServerNarrationPackage } = await import("../src/utils/speech.js");
    const result = await fetchServerNarrationPackage("fraction-meaning");

    // Should have called resource endpoint first
    assert.ok(
      calls.some((c) => c.url.includes("/api/resources/tts/lesson/")),
      `Expected resource-first endpoint. Got: ${JSON.stringify(calls.map((c) => c.url))}`,
    );
    // Should poll job endpoint
    assert.ok(
      calls.some((c) => c.url.includes("/api/jobs/job-test-123")),
      `Expected job polling endpoint. Got: ${JSON.stringify(calls.map((c) => c.url))}`,
    );
    // Should return result
    assert.equal(result.lessonId, "fraction-meaning");
    assert.equal(result.provider, "minimax");
  } finally {
    globalThis.fetch = oldFetch;
  }
});

test("fetchServerNarrationPackage returns immediately on sync completion", async () => {
  const calls = [];
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (url.includes("/api/resources/tts/lesson/")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: "completed",
          result: {
            lessonId: "fraction-meaning",
            provider: "minimax",
            lines: [{ index: 0, text: "直接返回", url: "/audio/0.mp3" }],
          },
        }),
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    const { fetchServerNarrationPackage } = await import("../src/utils/speech.js");
    const result = await fetchServerNarrationPackage("fraction-meaning");

    // Should NOT poll if already complete
    assert.equal(calls.length, 1, "Should not poll if sync complete");
    assert.ok(calls[0].includes("/api/resources/tts/lesson/"));
    assert.equal(result.lines[0].text, "直接返回");
  } finally {
    globalThis.fetch = oldFetch;
  }
});

test("fetchServerNarrationPackage polls until job completes", async () => {
  const calls = [];
  let pollCount = 0;
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (url.includes("/api/resources/tts/lesson/")) {
      return {
        ok: true,
        status: 202,
        json: async () => ({
          jobId: "job-poll-789",
          status: "pending",
        }),
      };
    }
    if (url.includes("/api/jobs/job-poll-789")) {
      pollCount++;
      return {
        ok: true,
        status: 200,
        json: async () =>
          pollCount < 3
            ? { status: "pending" }
            : {
                status: "completed",
                result: {
                  lessonId: "fraction-meaning",
                  lines: [{ index: 0, text: "轮询结果", url: "/audio/0.mp3" }],
                },
              },
      };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    const { fetchServerNarrationPackage } = await import("../src/utils/speech.js");
    const result = await fetchServerNarrationPackage("fraction-meaning");

    assert.ok(calls.filter((u) => u.includes("/api/jobs/")).length >= 3, "Should poll multiple times");
    assert.equal(result.lines[0].text, "轮询结果");
  } finally {
    globalThis.fetch = oldFetch;
  }
});