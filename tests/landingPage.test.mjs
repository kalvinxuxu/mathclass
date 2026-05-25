import assert from "node:assert/strict";
import test from "node:test";

import {
  getLandingPageContent,
  getLandingPrimaryCtaHref,
  getLandingSecondaryCtaHref,
  getLandingViewFromSearch,
} from "../src/utils/landingPage.js";

test("landing page content uses the approved four-section order", () => {
  const content = getLandingPageContent();

  assert.deepEqual(
    content.sections.map((section) => section.id),
    ["hero", "prototype-proof", "current-progress", "expansion-path"],
  );
});

test("landing page hero uses the approved investor-facing copy", () => {
  const content = getLandingPageContent();

  assert.equal(content.hero.title, "一个正在持续打磨的 AI 数学课堂产品原型");
  assert.equal(
    content.hero.subtitle,
    "支持讲解、互动练习与学习进度跟踪的数学课堂原型",
  );
});

test("landing page CTAs route to classroom demo and progress section", () => {
  assert.equal(getLandingPrimaryCtaHref(), "?view=classroom");
  assert.equal(getLandingSecondaryCtaHref(), "#current-progress");
});

test("landing view defaults to project and only switches on explicit classroom query", () => {
  assert.equal(getLandingViewFromSearch(""), "project");
  assert.equal(getLandingViewFromSearch("?view=classroom"), "classroom");
  assert.equal(getLandingViewFromSearch("?view=unknown"), "project");
});

test("landing prototype proof section exposes screenshot-focused evidence copy", () => {
  const content = getLandingPageContent();
  const proof = content.sections.find((section) => section.id === "prototype-proof");

  assert.equal(proof.title, "产品原型证明");
  assert.match(proof.summary, /课程讲解/);
  assert.match(proof.summary, /互动练习/);
  assert.match(proof.summary, /进度记录/);
});

test("landing hero CTA labels stay aligned with the approved spec", () => {
  const content = getLandingPageContent();

  assert.equal(content.hero.primaryCtaLabel, "查看产品演示");
  assert.equal(content.hero.secondaryCtaLabel, "了解当前进展");
});

test("teacher session renders ask form and resume button around answers", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "resume-ready",
      isInterrupted: true,
      pendingQuestion: "为什么必须平均分？",
      messages: [
        { role: "teacher", text: "先看这一页的关键。" },
        { role: "student", text: "为什么必须平均分？" },
        { role: "teacher", text: "因为只有平均分，每一份才一样大。" },
      ],
      suggestedPrompts: ["再举个生活例子"],
      resumeTargetSlide: 0,
      teacherMood: "happy-feedback",
      error: "",
      resumeBridgeText: "我们回到这一页。",
    },
  });

  assert.match(html, /继续主线讲解/);
  assert.match(html, /我们回到这一页/);
  assert.match(html, /teacher-session__bridge/);
  assert.match(html, /因为只有平均分，每一份才一样大/);
});

test("teacher panel renders interrupt actions when teacher session is interrupted", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "interrupted",
      isInterrupted: true,
      pendingQuestion: "",
      messages: [{ role: "teacher", text: "先看这一页的关键。" }],
      suggestedPrompts: ["换个例子讲讲"],
      resumeTargetSlide: 0,
      teacherMood: "listening",
      error: "",
    },
  });

  assert.match(html, /继续听/);
  assert.match(html, /我要提问/);
  assert.match(html, /teacher-avatar/);
});

test("active teacher session renders inline with the slide phase", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    slideIndex: 0,
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "narrating",
      isInterrupted: false,
      messages: [{ role: "teacher", text: "先看这一页的关键。" }],
      teacherMood: "speaking",
      error: "",
    },
  });

  assert.match(html, /phase-container--slides/);
  assert.match(html, /teacher-session/);
  assert.match(html, /slide-title/);
  assert.match(html, /先看这一页的关键。[\s\S]*slide-title|slide-title[\s\S]*先看这一页的关键。/);
});

test("teacher session surfaces suggested follow-up prompts and mode hint", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "interrupted",
      isInterrupted: true,
      messages: [{ role: "teacher", text: "这一页先看平均分。" }],
      suggestedPrompts: ["换个例子讲讲", "这一步为什么这样做？"],
      teacherMood: "listening",
      error: "",
    },
  });

  assert.match(html, /teacher-session__mode-hint/);
  assert.match(html, /老师正在等你的选择/);
  assert.match(html, /teacher-session__prompt-chip/);
  assert.match(html, /换个例子讲讲/);
});

test("resume-ready state keeps the teacher dialog bubbles visible", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "resume-ready",
      isInterrupted: true,
      messages: [
        { role: "teacher", text: "先看这一页的关键。" },
        { role: "student", text: "为什么必须平均分？" },
        { role: "teacher", text: "因为只有平均分，每一份才一样大。" },
      ],
      suggestedPrompts: ["再举个生活例子"],
      teacherMood: "happy-feedback",
      error: "",
      resumeBridgeText: "我们回到这一页。",
    },
  });

  assert.match(html, /teacher-bubble--student/);
  assert.match(html, /teacher-bubble--teacher/);
  assert.match(html, /为什么必须平均分/);
  assert.match(html, /因为只有平均分，每一份才一样大/);
});

test("teacher avatar renders as a portrait-only reference style", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "narrating",
      isInterrupted: false,
      messages: [{ role: "teacher", text: "我们先看这张图。" }],
      teacherMood: "speaking",
      error: "",
    },
  });

  assert.match(html, /teacher-avatar__halo/);
  assert.match(html, /teacher-avatar__portrait/);
  assert.doesNotMatch(html, /teacher-avatar__torso/);
  assert.doesNotMatch(html, /teacher-avatar__collar/);
});

test("teacher avatar uses the generated reference sheet for expressions", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "thinking",
      isInterrupted: true,
      messages: [{ role: "teacher", text: "让我想一想。" }],
      teacherMood: "thinking",
      error: "",
    },
  });

  assert.match(html, /teacher-avatar__portrait/);
  assert.match(html, /teacher-avatar__portrait--thinking/);
  assert.match(html, /teacher-agent-reference-sheet\.png/);
});

test("preparing state renders teacher prep progress and blocks explanation playback", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "introducing",
    teacherPrep: {
      status: "preparing",
      percent: 72,
      phaseLabel: "当前阶段：第 4/5 页语音生成中",
      currentSlide: 4,
      targetSlideCount: 5,
      jobId: "teacher-prep-1",
      error: "",
    },
  });

  assert.match(html, /72%/);
  assert.match(html, /第 4\/5 页语音生成中/);
  assert.doesNotMatch(html, /开始语音讲解/);
});

test("first five slides render teacher bubble from pre-generated lesson package", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    slideIndex: 2,
    teacherLessonPackage: {
      lessonId: "fraction-meaning",
      slides: [
        { slideIndex: 0, narrationText: "第一页讲稿", audioUrl: "/audio/0.mp3", status: "ready" },
        { slideIndex: 1, narrationText: "第二页讲稿", audioUrl: "/audio/1.mp3", status: "ready" },
        { slideIndex: 2, narrationText: "第三页讲稿", audioUrl: "/audio/2.mp3", status: "ready" },
      ],
    },
  });

  assert.match(html, /第三页讲稿/);
});
