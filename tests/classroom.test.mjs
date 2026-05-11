import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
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

test("buildLessonPackage normalizes lesson content", () => {
  const pkg = buildLessonPackage(lessons[0]);
  assert.equal(pkg.slides.length, 3);
  assert.equal(pkg.slides[0].order, 1);
  assert.equal(pkg.interaction.targetCount, 3);
  assert.equal(pkg.narrationTimeline.length, 3);
  assert.equal(pkg.narrationTimeline[0].text, lessons[0].narration[0]);
  assert.equal(lessons.length, 4);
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
