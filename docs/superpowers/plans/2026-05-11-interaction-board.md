# 小学数学交互看板增强 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add four classroom interaction board templates plus a teacher/debug manual switcher while keeping the single-entry linear lesson flow intact.

**Architecture:** Keep template selection in a small pure helper layer, keep lesson metadata in the curriculum file, and keep rendering inside the existing classroom page. The student experience stays automatic; the teacher/debug experience can override the template without changing lesson phase, quiz state, or summary logic.

**Tech Stack:** Plain ES modules, DOM rendering, CSS, and Node built-in tests (`node:test` + `node:assert/strict`).

---

### Task 1: Add a pure interaction-board template registry and lesson metadata helpers

**Files:**
- Create: `src/utils/interactionBoard.js`
- Modify: `src/data/mathCourse.js`
- Create: `tests/interactionBoard.test.mjs`

**What this task does**
- Defines the five board templates the classroom can render: `number-line`, `fraction-bar`, `area-split`, `problem-map`, and `general-board`.
- Adds a single helper for normalizing each lesson's interaction config so lessons can declare a default template, a small allowed template list, and whether teacher override is permitted.
- Adds tests for default matching and override selection before any UI changes land.

- [ ] **Step 1: Write the failing test**

```js
import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import {
  createInteractionConfig,
  resolveInteractionTemplate,
  getInteractionTemplateLabel,
} from "../src/utils/interactionBoard.js";

test("resolveInteractionTemplate prefers the lesson default template", () => {
  const result = resolveInteractionTemplate(lessons[0]);
  assert.equal(result.templateKey, "fraction-bar");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "分数条");
});

test("resolveInteractionTemplate accepts a manual override", () => {
  const result = resolveInteractionTemplate(lessons[1], "number-line");
  assert.equal(result.templateKey, "number-line");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "数轴");
});

test("createInteractionConfig fills the shared board fields", () => {
  const config = createInteractionConfig({
    kind: "problem-map",
    templateKey: "problem-map",
    prompt: "按顺序连接条件。",
    hint: "先读题，再找关系。",
    label: "两步解题",
  });

  assert.equal(config.templateKey, "problem-map");
  assert.equal(config.teacherOverrideAllowed, true);
  assert.equal(config.templateOptions.includes("general-board"), true);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/interactionBoard.test.mjs`

Expected: FAIL because `src/utils/interactionBoard.js` does not exist yet.

- [ ] **Step 3: Write the minimal implementation**

```js
export const INTERACTION_TEMPLATES = {
  "number-line": { label: "数轴" },
  "fraction-bar": { label: "分数条" },
  "area-split": { label: "面积拆分" },
  "problem-map": { label: "应用题关系图" },
  "general-board": { label: "通用理解板" },
};

const DEFAULT_TEMPLATE_OPTIONS = Object.keys(INTERACTION_TEMPLATES);

export function createInteractionConfig(config) {
  return {
    teacherOverrideAllowed: true,
    templateOptions: DEFAULT_TEMPLATE_OPTIONS,
    ...config,
  };
}

export function resolveInteractionTemplate(lesson, overrideTemplateKey = "") {
  const interaction = lesson.interaction;
  const templateKey = overrideTemplateKey || interaction.templateKey || interaction.kind || "general-board";
  return {
    templateKey: INTERACTION_TEMPLATES[templateKey] ? templateKey : "general-board",
    template: INTERACTION_TEMPLATES[templateKey] || INTERACTION_TEMPLATES["general-board"],
    templateOptions: interaction.templateOptions || DEFAULT_TEMPLATE_OPTIONS,
    teacherOverrideAllowed: interaction.teacherOverrideAllowed !== false,
  };
}

export function getInteractionTemplateLabel(templateKey) {
  return INTERACTION_TEMPLATES[templateKey]?.label || INTERACTION_TEMPLATES["general-board"].label;
}
```

Update the curriculum file so each lesson wraps its interaction config with `createInteractionConfig(...)` and declares a default template key:

```js
import { createInteractionConfig } from "../utils/interactionBoard.js";

const interaction = (config) => createInteractionConfig(config);

export const lessons = [
  {
    id: "fractions-meaning",
    grade: 4,
    subject: "math",
    title: "分数的意义",
    focus: "理解整体、平均分和分子分母的关系。",
    teacherGoal: "学会看懂 3/8 这样的分数写法。",
    narration: ["我们先看一个真实场景：把一个蛋糕平均分成 8 份。"],
    slides: [
      { title: "生活中的分数", body: "把一个蛋糕平均分成 8 份，吃掉 3 份，就是 3/8。", note: "先平均分，再决定取几份。" },
    ],
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      prompt: "点亮 3 个格子，表示 3/8。",
      hint: "从左到右点击格子，更容易看清“部分 / 整体”。",
      label: "3/8",
    }),
    quiz: { question: "把 8 等份中的 3 份写成分数是多少？", options: ["3/8", "8/3"], answerIndex: 0, explanation: "分母表示平均分成 8 份，分子表示取了 3 份。", retryHint: "先看清楚分母和分子，再选一次。" },
    summary: "你已经能用分数表示整体中的一部分。",
    masteryHint: "记住：先平均分，再写分数。",
    nextPreview: "下一课我们会看长方形面积。",
  }
];
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/interactionBoard.test.mjs`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/interactionBoard.js src/data/mathCourse.js tests/interactionBoard.test.mjs
git commit -m "feat: add interaction board registry"
```

### Task 2: Add teacher/debug override state without changing the lesson flow

**Files:**
- Modify: `src/utils/classroom.js`
- Modify: `src/main.js`

**What this task does**
- Adds a lightweight override field to classroom state so the current lesson can remember which template the teacher selected.
- Keeps the override separate from the lesson phase so template switching never resets narration, slides, quiz state, or summary state.
- Detects teacher/debug mode from the browser URL so the switcher stays hidden for regular students.

- [ ] **Step 1: Write the failing test**

```js
import assert from "node:assert/strict";
import test from "node:test";

import { advanceFlow, createClassroomState, setBoardTemplateOverride } from "../src/utils/classroom.js";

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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/classroom.test.mjs`

Expected: FAIL because `setBoardTemplateOverride` and the override fields do not exist yet.

- [ ] **Step 3: Write the minimal implementation**

```js
export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    slideIndex: 0,
    selectedCells: [],
    selectedQuizIndex: null,
    quizAttempt: 0,
    lastQuizResult: null,
    lessonResults: [],
    completedLessons: [],
    boardTemplateOverride: "",
    boardTemplateSource: "auto",
    voiceStatus: "idle",
    voiceBackend: "server",
    voiceLineIndex: -1,
    voiceError: "",
  };
}

export function setBoardTemplateOverride(state, templateKey) {
  return {
    ...state,
    boardTemplateOverride: templateKey,
    boardTemplateSource: templateKey ? "manual" : "auto",
  };
}

case "next-lesson":
  return event.hasNextLesson
    ? {
        ...state,
        phase: "introducing",
        lessonIndex: state.lessonIndex + 1,
        slideIndex: 0,
        selectedCells: [],
        selectedQuizIndex: null,
        quizAttempt: 0,
        lastQuizResult: null,
        boardTemplateOverride: "",
        boardTemplateSource: "auto",
        voiceStatus: "idle",
        voiceBackend: state.voiceBackend || "server",
        voiceLineIndex: -1,
        voiceError: "",
      }
    : {
        ...state,
        phase: "completed",
        voiceStatus: "finished",
      };
```

In `src/main.js`, derive teacher mode from the URL once at startup:

```js
const isTeacherMode = new URL(window.location.href).searchParams.get("mode") === "teacher";
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/classroom.test.mjs`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/classroom.js src/main.js tests/classroom.test.mjs
git commit -m "feat: add board override state"
```

### Task 3: Render the four interaction templates and add the teacher switcher

**Files:**
- Modify: `src/main.js`
- Modify: `src/styles/global.css`

**What this task does**
- Replaces the single generic grid board with four concrete visual templates plus a fallback board.
- Adds a small teacher/debug switcher that only changes the current board template, not the rest of the lesson flow.
- Keeps student mode automatic and teacher mode explicit.

- [ ] **Step 1: Write the failing test**

```js
import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import { resolveInteractionTemplate } from "../src/utils/interactionBoard.js";

test("fraction lessons default to the fraction bar template", () => {
  const result = resolveInteractionTemplate(lessons[0]);
  assert.equal(result.templateKey, "fraction-bar");
});

test("area lessons default to the area split template", () => {
  const result = resolveInteractionTemplate(lessons[2]);
  assert.equal(result.templateKey, "area-split");
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/interactionBoard.test.mjs`

Expected: FAIL until the lesson metadata and renderer are wired through.

- [ ] **Step 3: Write the minimal implementation**

```js
function renderInteractionBoard(lesson, pkg) {
  const { templateKey, template, templateOptions, teacherOverrideAllowed } = resolveInteractionTemplate(
    lesson,
    state.boardTemplateOverride,
  );

  const canSwitchTemplate = isTeacherMode && teacherOverrideAllowed;
  const boardBody =
    templateKey === "number-line"
      ? renderNumberLineBoard(lesson)
      : templateKey === "fraction-bar"
        ? renderFractionBarBoard(lesson)
        : templateKey === "area-split"
          ? renderAreaSplitBoard(lesson)
          : templateKey === "problem-map"
            ? renderProblemMapBoard(lesson)
            : renderGeneralBoard(lesson);

  return `
    <article class="panel board-panel ${state.phase === "interacting" ? "is-live" : ""}">
      <div class="panel__header">
        <div>
          <p class="eyebrow">交互看板</p>
          <h3>${template.label}</h3>
        </div>
        <span class="status-pill">${lesson.interaction.label}</span>
      </div>
      ${
        canSwitchTemplate
          ? `<div class="board-toolbar">${templateOptions
              .map(
                (optionKey) => `
                  <button
                    type="button"
                    class="template-chip ${optionKey === templateKey ? "is-active" : ""}"
                    data-action="switch-board-template"
                    data-template-key="${optionKey}"
                  >
                    ${getInteractionTemplateLabel(optionKey)}
                  </button>
                `,
              )
              .join("")}</div>`
          : ""
      }
      ${boardBody}
      <div class="board-panel__footer">
        <div class="board-panel__progress">看板会根据当前知识点自动匹配，也可以在老师模式下手动切换。</div>
        <button class="primary-button" type="button" data-action="enter-quiz" ${state.phase === "interacting" ? "" : "disabled"}>
          进入测验
        </button>
      </div>
    </article>
  `;
}
```

Add a template switch action in the click handler:

```js
if (action === "switch-board-template") {
  const nextTemplateKey = actionTarget.dataset.templateKey || "general-board";
  setState(setBoardTemplateOverride(state, nextTemplateKey));
  return;
}
```

Add the layout classes in `src/styles/global.css`:

```css
.board-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 14px;
}

.template-chip {
  border: 1px solid var(--border);
  background: var(--panel-soft);
  color: var(--text);
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 0.88rem;
}

.template-chip.is-active {
  border-color: var(--accent);
  color: var(--accent);
}

.board-template {
  min-height: 220px;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.01));
  padding: 16px;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm test`

Expected: PASS, and the classroom still renders with a single entry and the existing quiz/summary flow.

- [ ] **Step 5: Commit**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: render interaction board templates"
```

### Task 4: Verify the full classroom flow and smoke-test the build

**Files:**
- Modify: `tests/classroom.test.mjs`
- Modify: `scripts/smoke.mjs`

**What this task does**
- Confirms the new board override does not break the classroom state machine.
- Verifies the new templates still let the app build and run end to end.

- [ ] **Step 1: Add the regression test**

```js
import assert from "node:assert/strict";
import test from "node:test";

import { advanceFlow, createClassroomState } from "../src/utils/classroom.js";

test("manual board override survives within a lesson and clears on next lesson", () => {
  const state = {
    ...createClassroomState(),
    boardTemplateOverride: "problem-map",
    boardTemplateSource: "manual",
  };

  const corrected = advanceFlow(state, {
    type: "submit-quiz",
    correct: true,
    result: { correct: true, feedback: "答对了" },
  });

  assert.equal(corrected.boardTemplateOverride, "problem-map");
  assert.equal(corrected.phase, "summarizing");

  const nextLesson = advanceFlow(corrected, { type: "next-lesson", hasNextLesson: true });
  assert.equal(nextLesson.boardTemplateOverride, "");
  assert.equal(nextLesson.boardTemplateSource, "auto");
});
```

- [ ] **Step 2: Run the test to verify it fails before the code is wired**

Run: `node --test tests/classroom.test.mjs`

Expected: FAIL if any override reset logic is missing.

- [ ] **Step 3: Keep the smoke script aligned with the classroom app**

```js
import { readFile } from "node:fs/promises";

const files = [
  "index.html",
  "server.mjs",
  "scripts/generate-tts.ps1",
  "src/main.js",
  "src/data/mathCourse.js",
  "src/services/tts.js",
  "src/utils/classroom.js",
  "src/utils/interactionBoard.js",
  "src/utils/quiz.js",
  "src/utils/speech.js",
  "src/styles/global.css",
  "src/styles/theme.css",
];

for (const file of files) {
  await readFile(new URL(`../${file}`, import.meta.url));
}

console.log("Smoke check passed");
```

- [ ] **Step 4: Run the full verification commands**

Run:

```bash
node --test tests/interactionBoard.test.mjs tests/classroom.test.mjs tests/quiz.test.mjs
npm test
npm run build
```

Expected:

- `node --test ...` passes
- `npm test` passes
- `npm run build` passes

- [ ] **Step 5: Commit**

```bash
git add tests/classroom.test.mjs scripts/smoke.mjs
git commit -m "test: cover interaction board flow"
```

## Spec Coverage Check

- Automatic template matching: Task 1
- Teacher/debug manual switcher: Task 2 and Task 3
- Four main templates plus fallback: Task 1 and Task 3
- No disruption to lesson flow: Task 2 and Task 4
- Regression and build verification: Task 4

## Notes for Implementation

- Keep the student experience automatic by default.
- Keep the teacher/debug switcher visually quiet so it does not compete with the classroom content.
- Reuse the existing board completion logic rather than introducing a second interaction path.
- Do not add new learning entry points or new lesson phases in this pass.
