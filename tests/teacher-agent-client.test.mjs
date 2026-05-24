import test from "node:test";
import assert from "node:assert/strict";

test("startTeacherSession posts lesson context and returns JSON", async () => {
  const calls = [];
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      json: async () => ({ sessionId: "teacher-1", openingNarration: "你好" }),
    };
  };

  try {
    const { startTeacherSession } = await import("../src/utils/teacherAgentClient.js");
    const result = await startTeacherSession({ lessonId: "fraction-meaning" });
    assert.equal(calls[0].url, "/api/teacher/session");
    assert.equal(JSON.parse(calls[0].options.body).lessonId, "fraction-meaning");
    assert.equal(result.sessionId, "teacher-1");
  } finally {
    globalThis.fetch = oldFetch;
  }
});

test("askTeacher throws on non-ok response", async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 500,
    json: async () => ({ error: "boom" }),
  });

  try {
    const { askTeacher } = await import("../src/utils/teacherAgentClient.js");
    await assert.rejects(
      () => askTeacher({ sessionId: "teacher-1", question: "为什么？" }),
      /boom/,
    );
  } finally {
    globalThis.fetch = oldFetch;
  }
});