import test from "node:test";
import assert from "node:assert/strict";

import {
  createTeacherAgentService,
} from "../src/services/teacherAgent.js";

async function waitForPrepJob(jobId, service, maxMs = 2000) {
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    const status = service.getLessonPrepStatus({ jobId });
    if (status.status === "ready") return status;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("Prep job did not complete in time");
}

test("startSession builds an opening narration from lesson context", async () => {
  const service = createTeacherAgentService({ apiKey: "" });
  const result = await service.startSession({
    lessonId: "fraction-meaning",
    knowledgePointId: "fraction-meaning",
    lessonTitle: "分数的意义",
    lessonFocus: "理解平均分与单位1",
    currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
    slides: [{ title: "平均分", body: "把一个整体平均分成若干份。" }],
    currentQuestion: null,
    studentProgress: { completedLessons: [] },
    learnMode: "full",
  });

  assert.equal(typeof result.sessionId, "string");
  assert.equal(result.avatarState, "speaking");
  assert.equal(result.suggestedPrompts.length > 0, true);
  assert.match(result.openingNarration, /分数的意义/);
});

test("askQuestion appends history and returns a resume bridge", async () => {
  const service = createTeacherAgentService({ apiKey: "" });
  const session = await service.startSession({
    lessonId: "fraction-meaning",
    knowledgePointId: "fraction-meaning",
    lessonTitle: "分数的意义",
    lessonFocus: "理解平均分与单位1",
    currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
    slides: [{ title: "平均分", body: "把一个整体平均分成若干份。" }],
    currentQuestion: null,
    studentProgress: { completedLessons: [] },
    learnMode: "full",
  });

  const answer = await service.askQuestion({
    sessionId: session.sessionId,
    lessonContext: {
      lessonTitle: "分数的意义",
      currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
    },
    question: "为什么必须平均分？",
    messages: [],
    resumeAnchor: { slideIndex: 0 },
  });

  assert.match(answer.answer, /平均分/);
  assert.equal(answer.shouldResumeLesson, true);
  assert.match(answer.resumeBridgeText, /回到这一页|继续这一页/);
  assert.equal(answer.avatarState, "happy-feedback");
});

test("startSession uses MiniMax anthropic-compatible api when credentials are configured", async () => {
  const calls = [];
  const service = createTeacherAgentService({
    apiKey: "minimax-test-key",
    baseUrl: "https://api.minimax.io/anthropic",
    model: "MiniMax-M2.7",
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        text: async () =>
          JSON.stringify({
            id: "msg_123",
            type: "message",
            role: "assistant",
            model: "MiniMax-M2.7",
            content: [
              { type: "thinking", thinking: "先组织讲解。" },
              { type: "text", text: "今天我们先认识分数的意义。" },
            ],
            base_resp: { status_code: 0, status_msg: "success" },
          }),
      };
    },
  });

  const result = await service.startSession({
    lessonId: "fraction-meaning",
    knowledgePointId: "fraction-meaning",
    lessonTitle: "分数的意义",
    lessonFocus: "理解平均分与单位1",
    currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
    slides: [{ title: "平均分", body: "把一个整体平均分成若干份。" }],
    currentQuestion: null,
    studentProgress: { completedLessons: [] },
    learnMode: "full",
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.minimax.io/anthropic/v1/messages");
  assert.equal(calls[0].options.headers["X-Api-Key"], "minimax-test-key");
  assert.equal(JSON.parse(calls[0].options.body).model, "MiniMax-M2.7");
  assert.equal(result.openingNarration, "今天我们先认识分数的意义。");
});

test("startLessonPrep creates a preparing job capped to first five slides", async () => {
  const service = createTeacherAgentService({
    fetchImpl: async () => ({
      ok: true,
      text: async () => JSON.stringify({ content: [{ type: "text", text: "老师讲稿" }] }),
    }),
    synthesizeSpeech: async ({ text }) => ({ ok: true, audioUrl: `/audio/${encodeURIComponent(text)}.mp3` }),
  });

  const result = await service.startLessonPrep({
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: [
      { title: "1", body: "a" },
      { title: "2", body: "b" },
      { title: "3", body: "c" },
      { title: "4", body: "d" },
      { title: "5", body: "e" },
      { title: "6", body: "f" },
    ],
  });

  assert.equal(result.status, "preparing");
  assert.equal(result.targetSlideCount, 5);
  assert.match(result.jobId, /^teacher-prep-/);
});

test("getLessonPrepStatus returns ready with 100 percent when all first five slides are playable", async () => {
  const service = createTeacherAgentService({
    fetchImpl: async () => ({
      ok: true,
      text: async () => JSON.stringify({ content: [{ type: "text", text: "动态讲解" }] }),
    }),
    synthesizeSpeech: async () => ({ ok: true, audioUrl: "/audio/ready.mp3" }),
  });

  const { jobId } = await service.startLessonPrep({
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
  });

  // Wait for async job to complete
  await waitForPrepJob(jobId, service);

  const status = await service.getLessonPrepStatus({ jobId });

  assert.equal(status.status, "ready");
  assert.equal(status.percent, 100);
  assert.equal(status.package.slides.length, 5);
  assert.equal(status.package.slides.every((slide) => slide.status === "ready"), true);
});

test("prep status reaches 100 percent when fallback narration and fallback audio make slides playable", async () => {
  const service = createTeacherAgentService({
    fetchImpl: async () => { throw new Error("model unavailable"); },
    synthesizeSpeech: async () => ({ ok: false }),
  });

  const started = await service.startLessonPrep({
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
  });

  // Wait for async job to complete
  await waitForPrepJob(started.jobId, service);

  const status = await service.getLessonPrepStatus({ jobId: started.jobId });

  assert.equal(status.percent, 100);
  assert.equal(status.package.slides.every((slide) => slide.status === "fallback-ready"), true);
});
