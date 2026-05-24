import test from "node:test";
import assert from "node:assert/strict";

import {
  createTeacherAgentService,
} from "../src/services/teacherAgent.js";

test("startSession builds an opening narration from lesson context", () => {
  const service = createTeacherAgentService();
  const result = service.startSession({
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

test("askQuestion appends history and returns a resume bridge", () => {
  const service = createTeacherAgentService();
  const session = service.startSession({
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

  const answer = service.askQuestion({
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