## Implementation notes:

- Teacher prep jobs now block explanation start until `percent === 100`
- First five slide playback uses `teacherLessonPackage`
- `playTeacherSpeech` remains available only for interrupt-answer flows

---

# Teacher Agent Prefetch First Five Slides Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pre-generation flow that prepares dynamic teacher narration and TTS for the first five slides of a lesson, waits for 100% completion, shows real progress, and only then starts teaching.

**Architecture:** Keep the existing lesson and interrupt flow intact, but add a separate "teacher prep job" pipeline. The backend will generate a per-slide teacher lesson package plus progress state, and the frontend will block explanation start until the package is fully ready and then drive slide 1-5 playback from that package instead of the legacy lesson narration timeline.

**Tech Stack:** Node HTTP server, browser fetch client, existing `teacherAgent` service, existing `tts` service, plain JS frontend state in `src/main.js`, Node test runner

---

## File Map

- Modify: `src/services/teacherAgent.js`
  - Add teacher prep job creation, progress tracking, first-five-slide package generation, fallback-ready semantics, and retrieval methods.
- Modify: `src/services/tts.js`
  - Add a helper for generating a TTS clip for arbitrary teacher narration text and return a playable URL or fallback marker.
- Modify: `server.mjs`
  - Add HTTP endpoints for starting a prep job and polling prep status.
- Modify: `src/utils/teacherAgentClient.js`
  - Add client methods for starting and polling teacher prep.
- Modify: `src/main.js`
  - Add `teacherPrep` and `teacherLessonPackage` frontend state, progress UI, explanation gating, and pre-generated slide playback for slides 0-4.
- Modify: `src/utils/classroom.js`
  - Extend initial state with teacher prep defaults and keep explanation start idle while prep is running.
- Modify: `tests/teacher-agent.test.mjs`
  - Add service-level tests for prep job progress, ready state, and fallback-ready behavior.
- Modify: `tests/server-teacher-agent.test.mjs`
  - Add API tests for prep start and status polling.
- Modify: `tests/teacher-agent-client.test.mjs`
  - Add client fetch tests for prep APIs.
- Modify: `tests/classroom.test.mjs`
  - Add state-shape tests for `teacherPrep` defaults and explanation gating.
- Modify: `tests/landingPage.test.mjs`
  - Add render tests for progress panel text and blocking start until 100%.

### Task 1: Add Backend Prep Job Model and Service Tests

**Files:**
- Modify: `tests/teacher-agent.test.mjs`
- Modify: `src/services/teacherAgent.js`

- [x] **Step 1: Write failing prep-job tests in `tests/teacher-agent.test.mjs`**

```js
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

  const started = await service.startLessonPrep({
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
  });

  const status = await service.getLessonPrepStatus({ jobId: started.jobId });

  assert.equal(status.status, "ready");
  assert.equal(status.percent, 100);
  assert.equal(status.package.slides.length, 5);
  assert.equal(status.package.slides.every((slide) => slide.status === "ready"), true);
});
```

- [x] **Step 2: Run the service tests to verify they fail**

Run: `node --test tests/teacher-agent.test.mjs`  
Expected: FAIL with missing `startLessonPrep` and `getLessonPrepStatus`

- [x] **Step 3: Add prep-job service methods in `src/services/teacherAgent.js`**

```js
function createPrepJobId() {
  return `teacher-prep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clampPrepSlides(slides = []) {
  return slides.slice(0, 5).map((slide, index) => ({
    slideIndex: index,
    title: slide.title || `第${index + 1}页`,
    body: slide.body || "",
    note: slide.note || "",
    narrationText: "",
    audioUrl: "",
    audioBackend: "",
    status: "pending",
    usedFallbackNarration: false,
    usedFallbackAudio: false,
  }));
}

async function buildTeacherLessonPackage({ slides, lessonTitle, buildNarration, synthesizeSpeech }) {
  let completedNarrationCount = 0;
  let completedAudioCount = 0;

  for (const slide of slides) {
    slide.status = "generating-narration";
    const narration = await buildNarration({ lessonTitle, currentSlide: slide });
    slide.narrationText = narration.text;
    slide.usedFallbackNarration = narration.fallback;
    completedNarrationCount += 1;

    slide.status = "generating-audio";
    const audio = await synthesizeSpeech({ text: slide.narrationText, lessonId: lessonTitle, slideIndex: slide.slideIndex });
    slide.audioUrl = audio.audioUrl;
    slide.audioBackend = audio.backend;
    slide.usedFallbackAudio = audio.fallback;
    slide.status = narration.fallback || audio.fallback ? "fallback-ready" : "ready";
    completedAudioCount += 1;
  }

  return {
    completedNarrationCount,
    completedAudioCount,
    slides,
  };
}
```

- [x] **Step 4: Expose job start/status methods from `createTeacherAgentService`**

```js
const prepJobs = new Map();

async startLessonPrep(input) {
  const jobId = createPrepJobId();
  const slides = clampPrepSlides(input.slides);
  const job = {
    jobId,
    lessonId: input.lessonId,
    status: "preparing",
    percent: 0,
    phaseLabel: "正在生成第 1/5 页讲解文案",
    targetSlideCount: slides.length,
    package: { lessonId: input.lessonId, slides },
    error: "",
  };
  prepJobs.set(jobId, job);
  void runTeacherPrepJob(job, input, config, options);
  return { jobId, status: job.status, percent: job.percent, targetSlideCount: job.targetSlideCount };
},

async getLessonPrepStatus({ jobId }) {
  const job = prepJobs.get(jobId);
  if (!job) throw new Error(`Teacher prep job not found: ${jobId}`);
  return job;
},
```

- [x] **Step 5: Run the service tests to verify they pass**

Run: `node --test tests/teacher-agent.test.mjs`  
Expected: PASS including the new prep-job tests

- [x] **Step 6: Commit**

```bash
git add tests/teacher-agent.test.mjs src/services/teacherAgent.js
git commit -m "feat: add teacher prep job service"
```

### Task 2: Add Fallback-Ready Semantics and Percent Calculation

**Files:**
- Modify: `tests/teacher-agent.test.mjs`
- Modify: `src/services/teacherAgent.js`
- Modify: `src/services/tts.js`

- [x] **Step 1: Write failing fallback and percent tests**

```js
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

  const status = await service.getLessonPrepStatus({ jobId: started.jobId });

  assert.equal(status.percent, 100);
  assert.equal(status.package.slides.every((slide) => slide.status === "fallback-ready"), true);
});
```

- [x] **Step 2: Run the service tests to verify they fail**

Run: `node --test tests/teacher-agent.test.mjs`  
Expected: FAIL because fallback-ready and 100% progress are not yet implemented

- [x] **Step 3: Add dynamic-text TTS helper in `src/services/tts.js`**

```js
export async function synthesizeTeacherNarrationClip({ text, lessonId, slideIndex }) {
  try {
    const { audioHex, voice } = await requestMiniMaxSpeechForText(text);
    const fileName = `teacher-slide-${String(slideIndex).padStart(2, "0")}.mp3`;
    const filePath = join(ttsRoot, lessonId, fileName);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, Buffer.from(audioHex, "hex"));
    return {
      ok: true,
      audioUrl: `/output/tts/minimax/${lessonId}/${fileName}`,
      backend: "server",
      fallback: false,
      voice,
    };
  } catch {
    return {
      ok: true,
      audioUrl: "",
      backend: "browser",
      fallback: true,
      voice: "browser",
    };
  }
}
```

- [x] **Step 4: Update prep job calculation in `src/services/teacherAgent.js`**

```js
function computePrepPercent({ completedNarrationCount, completedAudioCount, targetSlideCount }) {
  if (!targetSlideCount) return 100;
  const perNarration = 50 / targetSlideCount;
  const perAudio = 50 / targetSlideCount;
  return Math.round((completedNarrationCount * perNarration) + (completedAudioCount * perAudio));
}

async function buildNarrationWithFallback({ lessonTitle, currentSlide }, config) {
  try {
    const response = await requestMiniMaxTeacher(config, [
      { role: "user", content: buildSlideNarrationPrompt({ lessonTitle, currentSlide }) },
    ]);
    return { text: response.text, fallback: false };
  } catch {
    return { text: buildSlideFallbackNarration({ lessonTitle, currentSlide }), fallback: true };
  }
}
```

- [x] **Step 5: Run the service tests to verify they pass**

Run: `node --test tests/teacher-agent.test.mjs`  
Expected: PASS with fallback-ready slides and 100% progress

- [x] **Step 6: Commit**

```bash
git add tests/teacher-agent.test.mjs src/services/teacherAgent.js src/services/tts.js
git commit -m "feat: add fallback-ready teacher prep progress"
```

### Task 3: Expose Prep Start and Status APIs

**Files:**
- Modify: `tests/server-teacher-agent.test.mjs`
- Modify: `tests/teacher-agent-client.test.mjs`
- Modify: `server.mjs`
- Modify: `src/utils/teacherAgentClient.js`

- [x] **Step 1: Write failing API tests in `tests/server-teacher-agent.test.mjs`**

```js
test("POST /api/teacher/prep starts a teacher prep job", async () => {
  const response = await requestJson(server, "POST", "/api/teacher/prep", {
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, "preparing");
  assert.match(response.body.jobId, /^teacher-prep-/);
});

test("GET /api/teacher/prep/status returns prep progress payload", async () => {
  const started = await requestJson(server, "POST", "/api/teacher/prep", {
    lessonId: "fraction-meaning",
    lessonTitle: "分数的意义",
    slides: Array.from({ length: 5 }, (_, i) => ({ title: `第${i + 1}页`, body: `内容${i + 1}` })),
  });

  const status = await requestJson(server, "GET", `/api/teacher/prep/status?jobId=${started.body.jobId}`);

  assert.equal(status.statusCode, 200);
  assert.ok(typeof status.body.percent === "number");
});
```

- [x] **Step 2: Write failing client tests in `tests/teacher-agent-client.test.mjs`**

```js
test("startTeacherLessonPrep posts lesson payload to prep endpoint", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => ({ jobId: "teacher-prep-1", status: "preparing", percent: 0 }) };
  };

  const result = await startTeacherLessonPrep({ lessonId: "fraction-meaning", slides: [{ title: "第一页", body: "内容" }] });

  assert.equal(calls[0].url, "/api/teacher/prep");
  assert.equal(result.status, "preparing");
});
```

- [x] **Step 3: Run API and client tests to verify they fail**

Run: `node --test tests/server-teacher-agent.test.mjs tests/teacher-agent-client.test.mjs`  
Expected: FAIL with missing prep endpoints and missing client methods

- [x] **Step 4: Add HTTP endpoints in `server.mjs`**

```js
if (requestUrl.pathname === "/api/teacher/prep" && req.method === "POST") {
  const payload = await readJson(req);
  const result = await teacherAgent.startLessonPrep(payload);
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(result));
  return;
}

if (requestUrl.pathname === "/api/teacher/prep/status" && req.method === "GET") {
  const jobId = requestUrl.searchParams.get("jobId");
  if (!jobId) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Missing jobId" }));
    return;
  }
  const result = await teacherAgent.getLessonPrepStatus({ jobId });
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(result));
  return;
}
```

- [x] **Step 5: Add client methods in `src/utils/teacherAgentClient.js`**

```js
export async function startTeacherLessonPrep(payload) {
  const response = await fetch("/api/teacher/prep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to start teacher lesson prep");
}

export async function getTeacherLessonPrepStatus(jobId) {
  const response = await fetch(`/api/teacher/prep/status?jobId=${encodeURIComponent(jobId)}`);
  return readJsonOrThrow(response, "Failed to load teacher lesson prep status");
}
```

- [x] **Step 6: Run API and client tests to verify they pass**

Run: `node --test tests/server-teacher-agent.test.mjs tests/teacher-agent-client.test.mjs`  
Expected: PASS

- [x] **Step 7: Commit**

```bash
git add tests/server-teacher-agent.test.mjs tests/teacher-agent-client.test.mjs server.mjs src/utils/teacherAgentClient.js
git commit -m "feat: add teacher prep progress APIs"
```

### Task 4: Add Frontend Prep State and Progress UI

**Files:**
- Modify: `tests/classroom.test.mjs`
- Modify: `tests/landingPage.test.mjs`
- Modify: `src/utils/classroom.js`
- Modify: `src/main.js`
- Modify: `src/styles/global.css`

- [x] **Step 1: Write failing state and render tests**

```js
test("createClassroomState initializes teacherPrep as idle", () => {
  const state = createClassroomState();
  assert.deepEqual(state.teacherPrep, {
    status: "idle",
    percent: 0,
    phaseLabel: "",
    currentSlide: 0,
    targetSlideCount: 0,
    jobId: "",
    error: "",
  });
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
```

- [x] **Step 2: Run classroom and render tests to verify they fail**

Run: `node --test tests/classroom.test.mjs tests/landingPage.test.mjs`  
Expected: FAIL because `teacherPrep` state and progress UI do not exist

- [x] **Step 3: Extend classroom state defaults in `src/utils/classroom.js`**

```js
function createTeacherPrepState() {
  return {
    status: "idle",
    percent: 0,
    phaseLabel: "",
    currentSlide: 0,
    targetSlideCount: 0,
    jobId: "",
    error: "",
  };
}

export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    slideIndex: 0,
    teacherPrep: createTeacherPrepState(),
    teacherLessonPackage: null,
    // existing fields stay unchanged
  };
}
```

- [x] **Step 4: Add progress panel render block in `src/main.js` and styles in `src/styles/global.css`**

```js
function renderTeacherPrepPanel(teacherPrep) {
  if (teacherPrep.status !== "preparing" && teacherPrep.status !== "error") return "";
  return `
    <section class="teacher-prep-panel">
      <p class="teacher-prep-panel__title">正在为老师准备前五页讲解... ${teacherPrep.percent}%</p>
      <div class="teacher-prep-panel__bar">
        <div class="teacher-prep-panel__fill" style="width: ${teacherPrep.percent}%"></div>
      </div>
      <p class="teacher-prep-panel__phase">${teacherPrep.phaseLabel}</p>
      ${teacherPrep.error ? `<p class="teacher-prep-panel__error">${teacherPrep.error}</p>` : ""}
    </section>
  `;
}
```

```css
.teacher-prep-panel {
  padding: 16px;
  border-radius: 16px;
  background: rgba(255, 244, 232, 0.92);
}

.teacher-prep-panel__bar {
  height: 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.teacher-prep-panel__fill {
  height: 100%;
  background: linear-gradient(90deg, #ff9f5a, #ff6f3c);
}
```

- [x] **Step 5: Run classroom and render tests to verify they pass**

Run: `node --test tests/classroom.test.mjs tests/landingPage.test.mjs`  
Expected: PASS including `teacherPrep` defaults and progress panel rendering

- [x] **Step 6: Commit**

```bash
git add tests/classroom.test.mjs tests/landingPage.test.mjs src/utils/classroom.js src/main.js src/styles/global.css
git commit -m "feat: add teacher prep state and progress UI"
```

### Task 5: Gate Explanation Start on 100% Prep Completion

**Files:**
- Modify: `tests/classroom.test.mjs`
- Modify: `src/main.js`

- [x] **Step 1: Write a failing explanation-gating test**

```js
test("open-explanation starts teacher prep instead of immediate narration replay", async () => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (url === "/api/teacher/prep") {
      return { ok: true, json: async () => ({ jobId: "teacher-prep-1", status: "preparing", percent: 0, targetSlideCount: 5 }) };
    }
    if (url.startsWith("/api/teacher/prep/status")) {
      return { ok: true, json: async () => ({ jobId: "teacher-prep-1", status: "ready", percent: 100, phaseLabel: "课堂讲解准备完成", package: { lessonId: "fraction-meaning", slides: [] } }) };
    }
    throw new Error(`Unexpected url ${url}`);
  };

  const { runActionForTest, getStateForTest } = await import("../src/main.js");
  await runActionForTest("open-explanation");
  const state = getStateForTest();

  assert.equal(calls.includes("/api/teacher/prep"), true);
  assert.equal(state.teacherPrep.status, "ready");
});
```

- [x] **Step 2: Run the classroom test to verify it fails**

Run: `node --test tests/classroom.test.mjs`  
Expected: FAIL because `open-explanation` still starts `voice.replay(...)` immediately

- [x] **Step 3: Replace the `open-explanation` branch in `src/main.js`**

```js
if (action === "open-explanation") {
  setState({
    ...state,
    teacherPrep: {
      status: "preparing",
      percent: 0,
      phaseLabel: "正在生成第 1/5 页讲解文案",
      currentSlide: 1,
      targetSlideCount: Math.min(5, pkg.slides.length),
      jobId: "",
      error: "",
    },
  });

  const started = await startTeacherLessonPrep({
    lessonId: lesson.id,
    knowledgePointId: lesson.knowledgePointId,
    lessonTitle: lesson.title,
    slides: pkg.slides,
  });

  await pollTeacherPrepUntilReady(started.jobId);
  return;
}
```

- [x] **Step 4: Add the poll loop in `src/main.js`**

```js
async function pollTeacherPrepUntilReady(jobId) {
  while (true) {
    const status = await getTeacherLessonPrepStatus(jobId);
    setState((current) => ({
      ...current,
      teacherPrep: {
        status: status.status,
        percent: status.percent,
        phaseLabel: status.phaseLabel,
        currentSlide: status.currentSlide,
        targetSlideCount: status.targetSlideCount,
        jobId,
        error: status.error || "",
      },
      teacherLessonPackage: status.package || current.teacherLessonPackage,
    }));

    if (status.status === "ready" && status.percent === 100) {
      updateState((current) => advanceFlow(current, { type: "open-explanation" }));
      return;
    }

    if (status.status === "error") return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
```

- [x] **Step 5: Run the classroom test to verify it passes**

Run: `node --test tests/classroom.test.mjs`  
Expected: PASS with explanation blocked until prep is ready

- [x] **Step 6: Commit**

```bash
git add tests/classroom.test.mjs src/main.js
git commit -m "feat: gate explanation on teacher prep readiness"
```

### Task 6: Switch Slide 1-5 Teaching to Pre-Generated Narration and Audio

**Files:**
- Modify: `tests/landingPage.test.mjs`
- Modify: `src/main.js`

- [x] **Step 1: Write failing playback tests**

```js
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
```

- [x] **Step 2: Run the render test to verify it fails**

Run: `node --test tests/landingPage.test.mjs`  
Expected: FAIL because render still relies on legacy `pkg.narrationTimeline`

- [x] **Step 3: Add package lookup helpers in `src/main.js`**

```js
function getPreparedSlideNarration(state, slideIndex) {
  const prepared = state.teacherLessonPackage?.slides?.find((slide) => slide.slideIndex === slideIndex);
  return prepared?.narrationText || "";
}

function getPreparedSlideAudio(state, slideIndex) {
  const prepared = state.teacherLessonPackage?.slides?.find((slide) => slide.slideIndex === slideIndex);
  return prepared?.audioUrl || "";
}
```

- [x] **Step 4: Use prepared narration/audio for slide indexes 0-4**

```js
if (action === "next-slide") {
  const nextIndex = Math.min(state.slideIndex + 1, pkg.slides.length - 1);
  setState({ ...state, slideIndex: nextIndex, voiceLineIndex: nextIndex });

  if (nextIndex < 5) {
    const narration = getPreparedSlideNarration(getState(), nextIndex);
    const audioUrl = getPreparedSlideAudio(getState(), nextIndex);
    setTeacherSession({
      mode: "narrating",
      messages: [{ role: "teacher", text: narration }],
    });
    await playPreparedTeacherAudio({ audioUrl, narration });
    return;
  }
}
```

- [x] **Step 5: Run the render test to verify it passes**

Run: `node --test tests/landingPage.test.mjs`  
Expected: PASS with prepared third-slide narration rendered from `teacherLessonPackage`

- [x] **Step 6: Commit**

```bash
git add tests/landingPage.test.mjs src/main.js
git commit -m "feat: play first five slides from prepared teacher package"
```

### Task 7: Run Focused Regression Suite and Document Behavior

**Files:**
- Modify: `docs/superpowers/plans/2026-05-25-teacher-agent-prefetch-first-five-slides-implementation-plan.md`

- [x] **Step 1: Run the focused regression suite**

Run: `node --test tests/teacher-agent.test.mjs tests/server-teacher-agent.test.mjs tests/teacher-agent-client.test.mjs tests/classroom.test.mjs tests/landingPage.test.mjs`  
Expected: PASS

- [x] **Step 2: Run the project smoke tests**

Run: `npm test`  
Expected: PASS

- [x] **Step 3: Update the completed plan with implementation notes**

```md
Implementation notes:
- Teacher prep jobs now block explanation start until `percent === 100`
- First five slide playback uses `teacherLessonPackage`
- `playTeacherSpeech` remains available only for interrupt-answer flows
```

- [x] **Step 4: Commit**

```bash
git add docs/superpowers/plans/2026-05-25-teacher-agent-prefetch-first-five-slides-implementation-plan.md
git commit -m "docs: mark teacher prep implementation validation"
```