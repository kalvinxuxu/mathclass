import test from "node:test";
import assert from "node:assert/strict";

process.env.PORT = "3110";
process.env.MINIMAX_API_KEY = "";
process.env.MINIMAX_TEXT_API_KEY = "";
const { server } = await import("../server.mjs");

test.after(() => {
  server.close();
});

test("POST /api/teacher/session returns session payload", async () => {
  const response = await fetch("http://localhost:3110/api/teacher/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lessonId: "fraction-meaning",
      knowledgePointId: "fraction-meaning",
      lessonTitle: "分数的意义",
      lessonFocus: "理解平均分与单位1",
      currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
      slides: [{ title: "平均分", body: "把一个整体平均分成若干份。" }],
      currentQuestion: null,
      studentProgress: { completedLessons: [] },
      learnMode: "full",
    }),
  });

  const json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(typeof json.sessionId, "string");
  assert.equal(json.avatarState, "speaking");
});

test("POST /api/teacher/ask returns an answer payload", async () => {
  const start = await fetch("http://localhost:3110/api/teacher/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lessonId: "fraction-meaning",
      knowledgePointId: "fraction-meaning",
      lessonTitle: "分数的意义",
      lessonFocus: "理解平均分与单位1",
      currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
      slides: [{ title: "平均分", body: "把一个整体平均分成若干份。" }],
      currentQuestion: null,
      studentProgress: { completedLessons: [] },
      learnMode: "full",
    }),
  });
  const session = await start.json();

  const response = await fetch("http://localhost:3110/api/teacher/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: session.sessionId,
      lessonContext: {
        lessonTitle: "分数的意义",
        currentSlide: { title: "平均分", body: "把一个整体平均分成若干份。" },
      },
      question: "为什么必须平均分？",
      messages: [],
      resumeAnchor: { slideIndex: 0 },
    }),
  });

  const json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(json.shouldResumeLesson, true);
  assert.match(json.answer, /平均分/);
});

test("POST /api/teacher/prep starts a teacher prep job", async () => {
  const response = await fetch("http://localhost:3110/api/teacher/prep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lessonId: "fraction-meaning",
      lessonTitle: "分数的意义",
      slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
    }),
  });

  const json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(json.status, "preparing");
  assert.match(json.jobId, /^teacher-prep-/);
});

test("GET /api/teacher/prep/status returns prep progress payload", async () => {
  const started = await fetch("http://localhost:3110/api/teacher/prep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lessonId: "fraction-meaning",
      lessonTitle: "分数的意义",
      slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
    }),
  });
  const startedJson = await started.json();

  const status = await fetch(`http://localhost:3110/api/teacher/prep/status?jobId=${startedJson.jobId}`);
  const json = await status.json();

  assert.equal(status.status, 200);
  assert.ok(typeof json.percent === "number");
});
