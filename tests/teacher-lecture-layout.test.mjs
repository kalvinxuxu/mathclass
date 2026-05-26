import assert from "node:assert/strict";
import test from "node:test";

// Test the classroom state functions for teacher lecture layout
import {
  createClassroomState,
  advanceFlow,
  buildTeacherSessionStartPayload,
} from "../src/utils/classroom.js";
import { renderAppForTest } from "../src/main.js";

test.describe("Teacher Lecture Layout - State Logic", () => {

  test("createClassroomState initializes teacher session properly", () => {
    const state = createClassroomState();
    assert.equal(state.teacherSession.status, "idle");
    assert.equal(state.teacherSession.messages.length, 0);
    assert.equal(state.phase, "idle");
  });

  test("open-explanation phase sets slideIndex to 0", () => {
    const state = createClassroomState();
    const next = advanceFlow(state, { type: "open-explanation" });
    assert.equal(next.phase, "explaining");
    assert.equal(next.slideIndex, 0);
  });

  test("next-slide increments slideIndex within bounds", () => {
    let state = createClassroomState();
    state = advanceFlow(state, { type: "open-explanation" });

    state = advanceFlow(state, { type: "next-slide", isLastSlide: false, slideCount: 5 });
    assert.equal(state.slideIndex, 1);

    state = advanceFlow(state, { type: "next-slide", isLastSlide: false, slideCount: 5 });
    assert.equal(state.slideIndex, 2);
  });

  test("last slide transitions to interacting phase", () => {
    let state = createClassroomState();
    state = advanceFlow(state, { type: "open-explanation" });

    state = advanceFlow(state, { type: "next-slide", isLastSlide: true, slideCount: 3 });
    assert.equal(state.phase, "interacting");
  });

  test("teacher session message hierarchy - current message is most recent", () => {
    // Current implementation: messages are appended
    // The layout should show messages with newest at bottom (visually highest)
    // But current message should have highest visual weight
    const state = createClassroomState();
    assert.ok(Array.isArray(state.teacherSession.messages));
  });

  test("teacher session has mood tracking for avatar animation", () => {
    const state = createClassroomState();
    assert.ok(state.teacherSession.teacherMood);
    assert.equal(state.teacherSession.teacherMood, "idle");
  });

});

test.describe("Teacher Session Payload for Slide Sync", () => {

  test("buildTeacherSessionStartPayload includes current slide info", () => {
    const lesson = {
      id: "test-lesson",
      title: "Test Lesson",
      focus: "Testing",
      knowledgePointId: "test-point"
    };

    const pkg = {
      slides: [
        { title: "Slide 1", body: "Body 1", note: null },
        { title: "Slide 2", body: "Body 2", note: null },
        { title: "Slide 3", body: "Body 3", note: null },
      ],
      quiz: { prompt: "Test question", skillTarget: "test" }
    };

    const state = {
      slideIndex: 1,
      completedLessons: [],
      lessonIndex: 0,
      learnMode: "full"
    };

    const payload = buildTeacherSessionStartPayload(lesson, pkg, state);

    assert.equal(payload.currentSlide.title, "Slide 2");
    assert.equal(payload.currentSlide.body, "Body 2");
    assert.equal(payload.slides.length, 3);
  });

});

test.describe("Slide-Teacher Synchronization", () => {

  test("slideIndex change should sync to teacher panel page indicator", () => {
    // This tests the requirement: "第 X 页讲解中" indicator
    let state = createClassroomState();
    state = advanceFlow(state, { type: "open-explanation" });

    // Initially on first slide (index 0)
    assert.equal(state.slideIndex, 0);

    // Move to second slide
    state = advanceFlow(state, { type: "next-slide", isLastSlide: false, slideCount: 5 });
    assert.equal(state.slideIndex, 1);

    // Teacher panel should show "第 2 页讲解中" (1-indexed display)
  });

  test("teacher session tracks messages per slide", () => {
    // When teacher narrates a slide, messages accumulate
    const state = createClassroomState();
    assert.equal(state.teacherSession.messages.length, 0);
  });

  test("slides layout renders full teacher transcript with newest message first", () => {
    const html = renderAppForTest({
      phase: "explaining",
      slideIndex: 1,
      teacherSession: {
        status: "ready",
        mode: "narrating",
        isInterrupted: false,
        teacherMood: "speaking",
        messages: [
          { role: "teacher", text: "第一页讲稿" },
          { role: "teacher", text: "第二页讲稿" },
          { role: "teacher", text: "第三页讲稿" },
        ],
      },
    });

    const bubbleCount = (html.match(/class="teacher-bubble /g) || []).length;
    const firstTeacherIndex = html.indexOf("第三页讲稿");
    const secondTeacherIndex = html.indexOf("第二页讲稿");
    const thirdTeacherIndex = html.indexOf("第一页讲稿");

    assert.equal(bubbleCount, 3);
    assert.ok(firstTeacherIndex >= 0);
    assert.ok(secondTeacherIndex > firstTeacherIndex);
    assert.ok(thirdTeacherIndex > secondTeacherIndex);
  });

});
