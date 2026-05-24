import assert from "node:assert/strict";
import test from "node:test";

import { getCurriculumUnit, lessons } from "../src/data/mathCourse.js";
import {
  advanceFlow,
  buildLessonPackage,
  createClassroomState,
  getPhaseLabel,
  getVoiceStatusLabel,
  isBoardSolved,
  setBoardTemplateOverride,
  summarizeLessonOutcome,
  toggleCellSelection,
} from "../src/utils/classroom.js";

test("curriculum exposes the Renjiao grade 5 lower-volume fraction unit", () => {
  const unit = getCurriculumUnit("fraction-meaning-and-properties");

  assert.equal(unit.title, "分数的意义和性质");
  assert.equal(unit.knowledgePoints.length, 7);
  assert.deepEqual(
    unit.knowledgePoints.map((point) => point.title),
    [
      "分数的意义",
      "分数与除法",
      "真分数和假分数",
      "分数的基本性质",
      "约分",
      "通分",
      "分数和小数的互化",
    ],
  );
});

test("buildLessonPackage normalizes fraction unit lesson content", () => {
  // Get fraction unit lessons
  const fractionUnitLessons = lessons.filter(l => l.unitId === "fraction-meaning-and-properties");
  const pkg = buildLessonPackage(fractionUnitLessons[0]);
  assert.equal(pkg.curriculumId, "renjiao-grade5-volume1");
  assert.equal(pkg.unitId, "fraction-meaning-and-properties");
  assert.equal(pkg.knowledgePointId, "fraction-meaning");
  assert.equal(pkg.slides.length, 3);
  assert.equal(pkg.slides[0].order, 1);
  assert.equal(pkg.interaction.conceptAction.includes("平均分"), true);
  assert.equal(pkg.questionBank[1].length, 3);
  assert.equal(pkg.quizChain.length, 3);
  assert.deepEqual(pkg.quizChain.map((question) => question.step), [1, 2, 3]);
  assert.deepEqual(pkg.quizChain.map((question) => question.difficulty), [1, 2, 3]);
  assert.equal(pkg.quiz.question, pkg.quizChain[0].prompt);
  assert.equal(pkg.quiz.difficultyLabel, "概念识别");
  assert.equal(pkg.narrationTimeline.length, 3);
  assert.equal(pkg.narrationTimeline[0].text, fractionUnitLessons[0].narration[0]);
  // Fraction unit has 7 lessons
  assert.equal(fractionUnitLessons.length, 7);
});

test("advanceFlow follows the linear classroom path", () => {
  let state = createClassroomState();

  state = advanceFlow(state, { type: "start" });
  assert.equal(state.phase, "introducing");
  assert.equal(getPhaseLabel(state.phase), "课前导入");

  state = advanceFlow(state, { type: "open-explanation" });
  assert.equal(state.phase, "explaining");

  state = advanceFlow(state, { type: "next-slide", isLastSlide: false, slideCount: 3 });
  assert.equal(state.slideIndex, 1);

  state = advanceFlow(state, { type: "next-slide", isLastSlide: true, slideCount: 3 });
  assert.equal(state.phase, "interacting");

  state = {
    ...state,
    selectedCells: toggleCellSelection([], 0),
  };
  state = {
    ...state,
    selectedCells: toggleCellSelection(state.selectedCells, 1),
    selectedQuizIndex: 0,
  };
  state = advanceFlow(state, {
    type: "submit-quiz",
    correct: true,
    result: {
      correct: true,
      feedback: "答对了",
    },
  });

  assert.equal(state.phase, "summarizing");
  assert.equal(state.completedLessons.includes(0), true);
  assert.equal(summarizeLessonOutcome({ quizAttempt: state.quizAttempt, correct: true }), "已掌握");
});

test("board selection helper tracks completion", () => {
  const selected = toggleCellSelection(toggleCellSelection([], 0), 1);
  assert.equal(isBoardSolved(selected, 2), true);
});

test("voice status labels stay human readable", () => {
  assert.equal(getVoiceStatusLabel("speaking", "server"), "服务端语音讲解中");
  assert.equal(getVoiceStatusLabel("speaking", "browser"), "浏览器语音讲解中");
  assert.equal(getVoiceStatusLabel("buffering"), "语音准备中");
  assert.equal(getVoiceStatusLabel("unavailable"), "浏览器不支持语音");
});

test("setBoardTemplateOverride marks the board as manual", () => {
  const state = createClassroomState();
  const next = setBoardTemplateOverride(state, "number-line");

  assert.equal(next.boardTemplateOverride, "number-line");
  assert.equal(next.boardTemplateSource, "manual");
});

test("next-lesson clears the board override for the new lesson", () => {
  const state = {
    ...createClassroomState(),
    boardTemplateOverride: "problem-map",
    boardTemplateSource: "manual",
  };

  const next = advanceFlow(state, { type: "next-lesson", hasNextLesson: true });

  assert.equal(next.boardTemplateOverride, "");
  assert.equal(next.boardTemplateSource, "auto");
});

test("quiz chain state advances through selected questions", () => {
  let state = createClassroomState();

  assert.equal(state.quizStepIndex, 0);

  state = advanceFlow({ ...state, phase: "quizzing" }, {
    type: "submit-quiz",
    correct: true,
    result: { correct: true, feedback: "答对了" },
    hasMoreQuizQuestions: true,
  });
  assert.equal(state.phase, "quizzing");
  assert.equal(state.lastQuizResult.correct, true);

  state = advanceFlow(state, { type: "next-quiz-question", quizLength: 3 });
  assert.equal(state.quizStepIndex, 1);
  assert.equal(state.selectedQuizIndex, null);
  assert.equal(state.lastQuizResult, null);

  state = advanceFlow(state, { type: "next-quiz-question", quizLength: 3 });
  assert.equal(state.quizStepIndex, 2);

  const done = advanceFlow(state, { type: "next-quiz-question", quizLength: 3 });
  assert.equal(done.phase, "summarizing");
});

test("next lesson clears quiz chain state", () => {
  const state = {
    ...createClassroomState(),
    quizStepIndex: 2,
    selectedQuizIndex: 1,
    lastQuizResult: { correct: true },
  };

  const next = advanceFlow(state, { type: "next-lesson", hasNextLesson: true });

  assert.equal(next.quizStepIndex, 0);
  assert.equal(next.selectedQuizIndex, null);
  assert.equal(next.lastQuizResult, null);
});

test("start-from-lesson resumes at the given lesson index", () => {
  const state = advanceFlow(createClassroomState(), {
    type: "start-from-lesson",
    lessonIndex: 3,
  });

  assert.equal(state.phase, "introducing");
  assert.equal(state.lessonIndex, 3);
});

test("start-from-lesson defaults to index 0 when no lessonIndex given", () => {
  const state = advanceFlow(createClassroomState(), { type: "start-from-lesson" });

  assert.equal(state.phase, "introducing");
  assert.equal(state.lessonIndex, 0);
});

test("start clears all progress and begins from first lesson", () => {
  const state = advanceFlow(createClassroomState(), { type: "start" });

  assert.equal(state.phase, "introducing");
  assert.equal(state.lessonIndex, 0);
  assert.deepEqual(state.completedLessons, []);
});

test("buildLessonPackage preserves question visual, answerFocus, and interaction metadata", () => {
  const lesson = lessons.find((item) => item.id === "equation-concept");
  const pkg = buildLessonPackage(lesson);

  assert.equal(pkg.quizChain[0].visual?.domain, "equation");
  assert.equal(pkg.quizChain[0].visual?.sceneType, "balance-basic");
  assert.deepEqual(pkg.quizChain[0].answerFocus, ["left", "right"]);
  assert.equal(pkg.quizChain[0].interaction?.templateKey, "fill-blank");
});

test("migrated lesson exposes a 12-question chain for the default classroom flow", () => {
  const lesson = lessons.find((item) => item.id === "parallelogram-area");
  const pkg = buildLessonPackage(lesson);

  assert.equal(pkg.quizChain.length, 12);
  assert.equal(pkg.quizChain[0].difficulty, 1);
  assert.equal(pkg.quizChain[11].difficulty, 4);
});

test("createClassroomState includes a resettable teacher session", () => {
  const state = createClassroomState();

  assert.deepEqual(state.teacherSession, {
    sessionId: "",
    status: "idle",
    mode: "idle",
    isInterrupted: false,
    pendingQuestion: "",
    messages: [],
    suggestedPrompts: [],
    resumeTargetSlide: 0,
    teacherMood: "idle",
    error: "",
  });
});

test("next-lesson resets teacher session state", () => {
  const state = {
    ...createClassroomState(),
    teacherSession: {
      sessionId: "session-1",
      status: "ready",
      mode: "answering",
      isInterrupted: true,
      pendingQuestion: "为什么要通分？",
      messages: [{ role: "student", text: "为什么要通分？" }],
      suggestedPrompts: ["再举个例子"],
      resumeTargetSlide: 2,
      teacherMood: "thinking",
      error: "timeout",
    },
  };

  const next = advanceFlow(state, { type: "next-lesson", hasNextLesson: true });

  assert.equal(next.teacherSession.sessionId, "");
  assert.equal(next.teacherSession.status, "idle");
  assert.equal(next.teacherSession.mode, "idle");
  assert.equal(next.teacherSession.messages.length, 0);
  assert.equal(next.teacherSession.teacherMood, "idle");
});

test("open-explanation initializes teacher session loading state", async () => {
  const { buildTeacherSessionStartPayload, initTeacherSessionForTest } = await import("../src/utils/classroom.js");
  const lesson = lessons.find((item) => item.id === "fraction-meaning");
  const pkg = buildLessonPackage(lesson);
  const result = initTeacherSessionForTest({
    lesson,
    pkg,
    slideIndex: 0,
  });

  assert.equal(result.status, "loading");
  assert.equal(result.mode, "narrating");
  assert.equal(result.teacherMood, "speaking");
});
