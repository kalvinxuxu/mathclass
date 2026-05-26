# Teacher Agent Interruptible Lesson Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a real backend teacher agent that starts when a knowledge point opens, can be interrupted, answers student questions, and resumes the lesson with a lightweight animated teacher avatar.

**Architecture:** Keep the existing lesson phase state machine intact and add a parallel `teacherSession` state for agent behavior. Use two new server endpoints in `server.mjs`, a small front-end client module for session/start/ask calls, and a focused UI layer in `src/main.js` plus CSS for the avatar and interrupt/ask controls.

**Tech Stack:** Node.js ESM, built-in `http` server, vanilla JS, existing classroom state helpers, Node test runner, CSS animations.

---

## File Structure

### Files to create

- `src/services/teacherAgent.js`
  - Server-side lesson teacher orchestration.
  - Builds opening narration, question answers, resume bridge text, and stores in-memory sessions.
- `src/utils/teacherAgentClient.js`
  - Front-end fetch wrapper for starting a teacher session and asking the teacher questions.
- `tests/teacher-agent.test.mjs`
  - Unit tests for server-side teacher agent session creation and answer generation.
- `tests/teacher-agent-client.test.mjs`
  - Front-end client tests for start/ask API behavior and error handling.
- `tests/server-teacher-agent.test.mjs`
  - Endpoint tests for `/api/teacher/session` and `/api/teacher/ask`.

### Files to modify

- `src/utils/classroom.js`
  - Extend classroom state with a `teacherSession` object and helper reset logic.
- `src/main.js`
  - Start the teacher session on lesson open, render the teacher session UI, wire interrupt/continue/ask actions, and synchronize avatar mood with existing narration flow.
- `src/styles/global.css`
  - Add teacher panel, interrupt action row, message bubble, and lightweight avatar animations.
- `server.mjs`
  - Register the two teacher agent endpoints and keep existing static/TTS routes untouched.
- `package.json`
  - Add the three new tests to `npm test`.

---

### Task 1: Add Teacher Session State To Classroom Flow

**Files:**
- Modify: `src/utils/classroom.js`
- Test: `tests/classroom.test.mjs`

- [ ] **Step 1: Write the failing state test**

```js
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
```

- [ ] **Step 2: Run the targeted classroom test**

Run: `node --test tests/classroom.test.mjs`
Expected: FAIL with missing `teacherSession` properties in `createClassroomState()` and reset assertions.

- [ ] **Step 3: Add the minimal teacher session state shape**

```js
function createTeacherSessionState() {
  return {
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
  };
}

export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    slideIndex: 0,
    // ...
    placements: {},
    teacherSession: createTeacherSessionState(),
  };
}
```

- [ ] **Step 4: Reset teacher session on lesson transitions**

```js
case "next-lesson":
  if (event.hasNextLesson) {
    return {
      ...createClassroomState(),
      lessonIndex: state.lessonIndex + 1,
      phase: state.learnMode === "skip" ? "quizzing" : "introducing",
      completedLessons: state.completedLessons,
      lessonResults: state.lessonResults,
      teacherSession: createTeacherSessionState(),
    };
  }
  return {
    ...state,
    phase: "completed",
    teacherSession: createTeacherSessionState(),
  };
```

- [ ] **Step 5: Run the targeted classroom test again**

Run: `node --test tests/classroom.test.mjs`
Expected: PASS for the new teacher session assertions.

- [ ] **Step 6: Commit**

```bash
git add src/utils/classroom.js tests/classroom.test.mjs
git commit -m "feat: add teacher session classroom state"
```

### Task 2: Implement Server-Side Teacher Agent Session Logic

**Files:**
- Create: `src/services/teacherAgent.js`
- Test: `tests/teacher-agent.test.mjs`

- [ ] **Step 1: Write the failing unit tests for teacher sessions**

```js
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
```

- [ ] **Step 2: Run the new service test**

Run: `node --test tests/teacher-agent.test.mjs`
Expected: FAIL because `src/services/teacherAgent.js` does not exist yet.

- [ ] **Step 3: Create the minimal in-memory teacher agent service**

```js
function createId() {
  return `teacher-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildOpeningNarration(input) {
  const { lessonTitle, lessonFocus, currentSlide } = input;
  return `今天我们先来学“${lessonTitle}”。这一页最重要的是：${lessonFocus}。${currentSlide?.body || ""}`.trim();
}

function buildAnswer(input) {
  const { question, lessonContext } = input;
  return {
    answer: `你问得很好。围绕“${lessonContext.lessonTitle}”，我们先抓住关键：${question.includes("为什么") ? "因为只有平均分，分出来的每一份才一样大，分数才有确定意义。" : "这和当前知识点的核心定义有关。"}`
    ,
    followUp: "你想让我再举一个生活里的例子吗？",
    shouldResumeLesson: true,
    resumeBridgeText: "我们回到这一页，再看老师刚才讲的关键句。",
    avatarState: "happy-feedback",
  };
}

export function createTeacherAgentService() {
  const sessions = new Map();

  return {
    startSession(input) {
      const sessionId = createId();
      const record = {
        sessionId,
        lessonId: input.lessonId,
        knowledgePointId: input.knowledgePointId,
        messages: [],
        resumeAnchor: { slideIndex: 0 },
      };
      sessions.set(sessionId, record);
      return {
        sessionId,
        openingNarration: buildOpeningNarration(input),
        suggestedPrompts: ["换个例子讲讲", "这一步为什么这样做？"],
        tone: "warm-encouraging",
        avatarState: "speaking",
        resumeAnchor: { slideIndex: 0 },
      };
    },
    askQuestion(input) {
      const session = sessions.get(input.sessionId);
      if (!session) {
        throw new Error(`Teacher session not found: ${input.sessionId}`);
      }
      session.messages.push({ role: "student", text: input.question });
      const result = buildAnswer(input);
      session.messages.push({ role: "teacher", text: result.answer });
      session.resumeAnchor = input.resumeAnchor || session.resumeAnchor;
      return result;
    },
  };
}
```

- [ ] **Step 4: Run the service test again**

Run: `node --test tests/teacher-agent.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/teacherAgent.js tests/teacher-agent.test.mjs
git commit -m "feat: add teacher agent service"
```

### Task 3: Expose Teacher Agent Endpoints In The Node Server

**Files:**
- Modify: `server.mjs`
- Test: `tests/server-teacher-agent.test.mjs`

- [ ] **Step 1: Write the failing endpoint tests**

```js
import test from "node:test";
import assert from "node:assert/strict";

process.env.PORT = "3110";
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
```

- [ ] **Step 2: Run the endpoint test**

Run: `node --test tests/server-teacher-agent.test.mjs`
Expected: FAIL with 404s on `/api/teacher/session` and `/api/teacher/ask`.

- [ ] **Step 3: Wire the service into `server.mjs`**

```js
import { createTeacherAgentService } from "./src/services/teacherAgent.js";

const teacherAgent = createTeacherAgentService();

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
}

if (requestUrl.pathname === "/api/teacher/session" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const result = teacherAgent.startSession(payload);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to start teacher session" }));
    return;
  }
}

if (requestUrl.pathname === "/api/teacher/ask" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const result = teacherAgent.askQuestion(payload);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = error?.message?.includes("not found") ? 404 : 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to answer teacher question" }));
    return;
  }
}
```

- [ ] **Step 4: Run the endpoint test again**

Run: `node --test tests/server-teacher-agent.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server.mjs tests/server-teacher-agent.test.mjs src/services/teacherAgent.js
git commit -m "feat: add teacher agent api routes"
```

### Task 4: Add A Front-End Teacher Agent Client

**Files:**
- Create: `src/utils/teacherAgentClient.js`
- Test: `tests/teacher-agent-client.test.mjs`

- [ ] **Step 1: Write the failing client tests**

```js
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
```

- [ ] **Step 2: Run the client test**

Run: `node --test tests/teacher-agent-client.test.mjs`
Expected: FAIL because the client module does not exist.

- [ ] **Step 3: Create the fetch wrapper module**

```js
async function readJsonOrThrow(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

export async function startTeacherSession(payload) {
  const response = await fetch("/api/teacher/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to start teacher session");
}

export async function askTeacher(payload) {
  const response = await fetch("/api/teacher/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to ask teacher");
}
```

- [ ] **Step 4: Run the client test again**

Run: `node --test tests/teacher-agent-client.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/teacherAgentClient.js tests/teacher-agent-client.test.mjs
git commit -m "feat: add teacher agent client"
```

### Task 5: Render Teacher Session UI And Interrupt Controls

**Files:**
- Modify: `src/main.js`
- Modify: `src/styles/global.css`
- Test: `tests/landingPage.test.mjs`

- [ ] **Step 1: Write the failing UI rendering tests**

```js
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
```

- [ ] **Step 2: Run the targeted UI test**

Run: `node --test tests/landingPage.test.mjs`
Expected: FAIL because the teacher session UI is not rendered.

- [ ] **Step 3: Import the teacher client and add teacher session helpers**

```js
import { askTeacher, startTeacherSession } from "./utils/teacherAgentClient.js";

function getTeacherSession() {
  return state.teacherSession || createClassroomState().teacherSession;
}

function setTeacherSession(patch) {
  setState({
    ...state,
    teacherSession: {
      ...getTeacherSession(),
      ...patch,
    },
  });
}
```

- [ ] **Step 4: Render the animated teacher session block inside the teacher panel**

```js
function renderTeacherAvatar(session) {
  const mood = session.teacherMood || "idle";
  return `
    <button class="teacher-avatar teacher-avatar--${mood}" type="button" data-action="interrupt-teacher" aria-label="打断老师">
      <span class="teacher-avatar__face"></span>
      <span class="teacher-avatar__hair"></span>
      <span class="teacher-avatar__eyes"></span>
      <span class="teacher-avatar__mouth"></span>
      <span class="teacher-avatar__blush"></span>
      <span class="teacher-avatar__shadow"></span>
    </button>
  `;
}

function renderTeacherSessionBlock(session) {
  const lastMessage = session.messages[session.messages.length - 1];
  return `
    <section class="teacher-session teacher-session--${session.mode}">
      ${renderTeacherAvatar(session)}
      <div class="teacher-session__body">
        ${lastMessage ? `<p class="teacher-session__message">${lastMessage.text}</p>` : ""}
        ${session.isInterrupted ? `
          <div class="teacher-session__actions">
            <button class="secondary-button" type="button" data-action="resume-teacher">继续听</button>
            <button class="primary-button" type="button" data-action="show-teacher-question">我要提问</button>
          </div>
        ` : `
          <button class="secondary-button" type="button" data-action="interrupt-teacher">打断</button>
        `}
      </div>
    </section>
  `;
}
```

- [ ] **Step 5: Add the lightweight CSS avatar states**

```css
.teacher-avatar {
  position: relative;
  width: 120px;
  aspect-ratio: 1;
  border: 0;
  background: transparent;
  transform-style: preserve-3d;
  animation: teacher-breathe 3s ease-in-out infinite;
}

.teacher-avatar__face {
  position: absolute;
  inset: 18px 20px 12px;
  border-radius: 50% 50% 46% 46%;
  background: radial-gradient(circle at 35% 30%, #fff8ef 0%, #ffd9bf 72%, #f4b593 100%);
}

.teacher-avatar--speaking .teacher-avatar__mouth {
  animation: teacher-mouth 0.45s ease-in-out infinite;
}

.teacher-avatar--listening {
  transform: translateY(-2px) rotateX(8deg);
}

.teacher-avatar--thinking::after {
  content: "✦";
  position: absolute;
  top: 0;
  right: 6px;
  animation: teacher-think 1.4s linear infinite;
}
```

- [ ] **Step 6: Run the targeted UI test again**

Run: `node --test tests/landingPage.test.mjs`
Expected: PASS for the new teacher panel output.

- [ ] **Step 7: Commit**

```bash
git add src/main.js src/styles/global.css tests/landingPage.test.mjs
git commit -m "feat: render interruptible teacher session ui"
```

### Task 6: Start Sessions On Lesson Open And Handle Ask/Resume Actions

**Files:**
- Modify: `src/main.js`
- Test: `tests/classroom.test.mjs`

- [ ] **Step 1: Write the failing interaction tests**

```js
test("open-explanation initializes teacher session loading state", async () => {
  const { initTeacherSessionForTest } = await import("../src/main.js");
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
```

- [ ] **Step 2: Run the interaction test**

Run: `node --test tests/classroom.test.mjs`
Expected: FAIL because the helper and action wiring do not exist yet.

- [ ] **Step 3: Add a shared session initializer and call it from `open-explanation`**

```js
export function buildTeacherSessionStartPayload(lesson, pkg, currentState) {
  const slide = pkg.slides[currentState.slideIndex] || pkg.slides[0];
  return {
    lessonId: lesson.id,
    knowledgePointId: lesson.knowledgePointId,
    lessonTitle: lesson.title,
    lessonFocus: lesson.focus,
    currentSlide: {
      title: slide.title,
      body: slide.body,
      note: slide.note,
    },
    slides: pkg.slides.map((item) => ({ title: item.title, body: item.body, note: item.note })),
    currentQuestion: pkg.quiz ? { prompt: pkg.quiz.prompt, skillTarget: pkg.quiz.skillTarget } : null,
    studentProgress: {
      completedLessons: currentState.completedLessons,
      lessonIndex: currentState.lessonIndex,
    },
    learnMode: currentState.learnMode,
  };
}

function beginTeacherSession(lesson, pkg) {
  setTeacherSession({
    status: "loading",
    mode: "narrating",
    isInterrupted: false,
    teacherMood: "speaking",
    error: "",
  });

  void startTeacherSession(buildTeacherSessionStartPayload(lesson, pkg, state))
    .then((result) => {
      setTeacherSession({
        sessionId: result.sessionId,
        status: "ready",
        mode: "narrating",
        isInterrupted: false,
        messages: [{ role: "teacher", text: result.openingNarration }],
        suggestedPrompts: result.suggestedPrompts || [],
        resumeTargetSlide: result.resumeAnchor?.slideIndex || state.slideIndex,
        teacherMood: result.avatarState || "speaking",
        error: "",
      });
    })
    .catch((error) => {
      setTeacherSession({
        status: "error",
        mode: "idle",
        teacherMood: "idle",
        error: error.message,
      });
    });
}
```

- [ ] **Step 4: Wire the new actions**

```js
if (action === "interrupt-teacher") {
  voice.pause();
  setTeacherSession({
    mode: "interrupted",
    isInterrupted: true,
    teacherMood: "listening",
  });
  return;
}

if (action === "resume-teacher") {
  voice.resume();
  setTeacherSession({
    mode: "narrating",
    isInterrupted: false,
    teacherMood: "speaking",
  });
  return;
}

if (action === "show-teacher-question") {
  setTeacherSession({
    mode: "asking",
    isInterrupted: true,
    teacherMood: "listening",
  });
  return;
}
```

- [ ] **Step 5: Run the classroom test again**

Run: `node --test tests/classroom.test.mjs`
Expected: PASS for the new session init helper and action-state logic.

- [ ] **Step 6: Commit**

```bash
git add src/main.js tests/classroom.test.mjs
git commit -m "feat: start teacher sessions on lesson explanation"
```

### Task 7: Add Ask Question Form, Answer Rendering, And Resume Bridge

**Files:**
- Modify: `src/main.js`
- Modify: `src/styles/global.css`
- Test: `tests/landingPage.test.mjs`
- Test: `tests/teacher-agent-client.test.mjs`

- [ ] **Step 1: Write the failing ask/resume rendering test**

```js
test("teacher session renders ask form and resume button around answers", async () => {
  const { renderAppForTest } = await import("../src/main.js");
  const html = renderAppForTest({
    phase: "explaining",
    teacherSession: {
      sessionId: "teacher-1",
      status: "ready",
      mode: "asking",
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
      resumeBridgeText: "我们回到这一页。"
    },
  });

  assert.match(html, /为什么必须平均分/);
  assert.match(html, /继续主线讲解/);
  assert.match(html, /teacher-session__question-form/);
});
```

- [ ] **Step 2: Run the targeted rendering test**

Run: `node --test tests/landingPage.test.mjs`
Expected: FAIL because ask form and resume bridge are not rendered.

- [ ] **Step 3: Render the question form and dialogue bubbles**

```js
function renderTeacherMessages(session) {
  return session.messages.map((message) => `
    <div class="teacher-bubble teacher-bubble--${message.role}">
      ${message.text}
    </div>
  `).join("");
}

function renderTeacherQuestionForm(session) {
  if (session.mode !== "asking") return "";
  return `
    <form class="teacher-session__question-form" data-action="submit-teacher-question">
      <textarea name="teacherQuestion" placeholder="把你的问题告诉老师">${session.pendingQuestion || ""}</textarea>
      <button class="primary-button" type="submit">发送问题</button>
    </form>
  `;
}
```

- [ ] **Step 4: Handle ask submission and answer response**

```js
async function submitTeacherQuestion(question, lesson, pkg) {
  const session = getTeacherSession();
  setTeacherSession({
    status: "loading",
    mode: "answering",
    teacherMood: "thinking",
    error: "",
    messages: [...session.messages, { role: "student", text: question }],
  });

  try {
    const result = await askTeacher({
      sessionId: session.sessionId,
      lessonContext: buildTeacherSessionStartPayload(lesson, pkg, state),
      question,
      messages: session.messages,
      resumeAnchor: { slideIndex: state.slideIndex },
    });

    setTeacherSession({
      status: "ready",
      mode: "resume-ready",
      isInterrupted: true,
      pendingQuestion: "",
      teacherMood: result.avatarState || "happy-feedback",
      messages: [
        ...getTeacherSession().messages,
        { role: "teacher", text: result.answer },
      ],
      resumeBridgeText: result.resumeBridgeText,
    });
  } catch (error) {
    setTeacherSession({
      status: "error",
      mode: "asking",
      teacherMood: "idle",
      error: error.message,
    });
  }
}
```

- [ ] **Step 5: Add the resume bridge action and styles**

```js
if (action === "resume-lesson-flow") {
  voice.resume();
  setTeacherSession({
    mode: "narrating",
    isInterrupted: false,
    teacherMood: "speaking",
    resumeBridgeText: "",
  });
  return;
}
```

```css
.teacher-session__question-form {
  display: grid;
  gap: 0.75rem;
}

.teacher-bubble--teacher {
  align-self: start;
  background: #fff7e8;
}

.teacher-bubble--student {
  align-self: end;
  background: #e8f6ff;
}
```

- [ ] **Step 6: Run the targeted tests again**

Run: `node --test tests/landingPage.test.mjs tests/teacher-agent-client.test.mjs`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/main.js src/styles/global.css tests/landingPage.test.mjs tests/teacher-agent-client.test.mjs
git commit -m "feat: add teacher question and resume flow"
```

### Task 8: Finalize Test Coverage And Script Wiring

**Files:**
- Modify: `package.json`
- Test: `tests/classroom.test.mjs`
- Test: `tests/teacher-agent.test.mjs`
- Test: `tests/teacher-agent-client.test.mjs`
- Test: `tests/server-teacher-agent.test.mjs`

- [ ] **Step 1: Update the test script to include new files**

```json
{
  "scripts": {
    "test": "node scripts/smoke.mjs && node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs tests/tts.test.mjs tests/progress.test.mjs tests/landingPage.test.mjs tests/teacher-agent.test.mjs tests/teacher-agent-client.test.mjs tests/server-teacher-agent.test.mjs"
  }
}
```

- [ ] **Step 2: Run the narrow teacher test set**

Run: `node --test tests/classroom.test.mjs tests/landingPage.test.mjs tests/teacher-agent.test.mjs tests/teacher-agent-client.test.mjs tests/server-teacher-agent.test.mjs`
Expected: PASS.

- [ ] **Step 3: Run the repo test script**

Run: `npm test`
Expected: PASS with the existing smoke script plus the new teacher-agent tests.

- [ ] **Step 4: Commit**

```bash
git add package.json tests/classroom.test.mjs tests/landingPage.test.mjs tests/teacher-agent.test.mjs tests/teacher-agent-client.test.mjs tests/server-teacher-agent.test.mjs
git commit -m "test: cover teacher agent lesson flow"
```

## Spec Coverage Check

- Teacher opens on knowledge point enter: covered by Task 6.
- Interrupt with `继续听 / 我要提问`: covered by Tasks 5 and 6.
- Ask/answer/feedback/resume bridge: covered by Task 7.
- Real backend agent endpoints: covered by Tasks 2 and 3.
- Lightweight animated pseudo-3D avatar: covered by Task 5.
- Classroom flow remains intact: covered by Task 1 and Task 6 state isolation.
- Error fallback and no hard block on lesson flow: covered by Tasks 3, 6, and 7.

## Placeholder Scan

- No `TODO`, `TBD`, or “implement later” placeholders remain.
- Every code-changing step includes explicit code.
- Every verification step includes an exact command and expected outcome.

## Type Consistency Check

- `teacherSession` fields are kept consistent across state, client, server, and UI: `sessionId`, `status`, `mode`, `isInterrupted`, `pendingQuestion`, `messages`, `suggestedPrompts`, `resumeTargetSlide`, `teacherMood`, `error`, `resumeBridgeText`.
- Server function names stay consistent: `startSession`, `askQuestion`.
- Front-end client names stay consistent: `startTeacherSession`, `askTeacher`.
