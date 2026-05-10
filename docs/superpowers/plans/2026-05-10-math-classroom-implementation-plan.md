# 小学数学 AI 课堂学习 APP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current physics lab with a single-entry, linear小学高年级数学课堂 app that drives each knowledge point through explanation, visualization, quiz, correction, and summary.

**Architecture:** Keep the browser app as a small ES module system. `src/main.js` will become the bootstrap for a single classroom flow, while new helper modules hold curriculum data, lesson state, and rendering helpers. The UI will stay DOM-first for now so the app remains self-contained and easy to run locally, but the flow will be structured enough to swap in richer AI/TTS services later.

**Tech Stack:** Plain ES modules in the browser, TypeScript tests already present in the repo for helper logic, native DOM rendering, CSS variables, and the existing lightweight Node-based build/smoke scripts.

---

### Task 1: Rebrand the shell and metadata for the math classroom app

**Files:**
- Modify: `index.html`
- Modify: `src/styles/theme.css`
- Modify: `src/styles/global.css`

**What this task does**
- Replace the physics-first title, description, and copy with小学数学课堂 wording.
- Introduce a cleaner classroom visual language with one obvious entry, a lesson stage, a teacher panel, a slide panel, an interaction board, and a result area.
- Keep the app readable on desktop and usable on smaller screens.

- [ ] **Step 1: Update metadata and runtime title**

```html
<title>小学数学 AI 课堂</title>
<meta
  name="description"
  content="面向小学高年级的数学课堂学习 APP，支持 AI 讲解、幻灯片、交互看板和随堂测验。"
/>
```

- [ ] **Step 2: Replace the global visual system**

```css
:root {
  color-scheme: dark;
  --bg: #07111f;
  --panel: #10213c;
  --panel-soft: #152947;
  --text: #f5f7fb;
  --muted: #9eb0d0;
  --border: rgba(255, 255, 255, 0.1);
  --accent: #6ad7ff;
  --accent-2: #ffd166;
  --success: #75e0a6;
  --danger: #ff7aa2;
  font-family: "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif;
}
```

- [ ] **Step 3: Add classroom layout primitives**

```css
.app-shell {
  max-width: 1360px;
  margin: 0 auto;
  padding: 28px 20px 48px;
}

.classroom-stage {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(320px, 0.6fr);
  gap: 18px;
}
```

- [ ] **Step 4: Verify the shell still loads**

Run: `node scripts/smoke.mjs`
Expected: `Smoke check passed`

### Task 2: Add curriculum, lesson, and mastery helpers

**Files:**
- Create: `src/data/mathCourse.js`
- Create: `src/utils/classroom.js`
- Create: `src/utils/quiz.js`
- Modify: `tests/app.smoke.test.tsx`
- Create: `tests/utils/classroom.test.ts`

**What this task does**
- Define a single first-version lesson set for grades 4-6 math.
- Generate the lesson package the UI will render: teacher script, slides, interaction model, quiz items, and summary copy.
- Keep the data structure simple so the first lesson can run without a backend.

- [ ] **Step 1: Write the lesson content model**

```js
export const curriculum = [
  {
    id: "fractions-intro",
    grade: 4,
    subject: "math",
    title: "分数的意义",
    focus: "理解整体、部分和单位“1”",
    examples: [
      "把一个蛋糕平均分成 8 份，取其中 3 份",
      "用分数条表示 3/8",
    ],
  },
];
```

- [ ] **Step 2: Add helpers that turn a knowledge point into a classroom package**

```js
export function buildLessonPackage(lesson) {
  return {
    narration: [`今天我们学习${lesson.title}。`, `先看生活例子，再做一题。`],
    slides: [
      { title: lesson.title, body: lesson.focus },
      { title: "例题", body: lesson.examples[0] },
    ],
    interaction: { type: "fraction-bar", prompt: "拖动表示 3/8" },
    quiz: [{ question: "把 8 等份中的 3 份写成分数是多少？", answer: "3/8" }],
    summary: `你已经学会${lesson.title}的核心概念。`,
  };
}
```

- [ ] **Step 3: Add mastery scoring and retry logic**

```js
export function evaluateQuizAnswer(answer, expected) {
  const correct = String(answer).trim() === String(expected).trim();
  return {
    correct,
    masteryDelta: correct ? 1 : -1,
    feedback: correct ? "答对了，进入下一步。" : "再看一遍图示，然后重试一次。",
  };
}
```

- [ ] **Step 4: Add helper tests**

```ts
import { describe, expect, it } from "vitest";
import { buildLessonPackage } from "../../src/utils/classroom";

describe("buildLessonPackage", () => {
  it("produces a linear classroom package", () => {
    const lesson = { title: "分数的意义", focus: "理解单位1", examples: ["例题"] };
    const pkg = buildLessonPackage(lesson);
    expect(pkg.slides).toHaveLength(2);
    expect(pkg.quiz[0].answer).toBe("3/8");
  });
});
```

Run: `npm test`
Expected: helper tests pass and the smoke test still passes

### Task 3: Rewrite the browser app into a single-entry linear classroom flow

**Files:**
- Modify: `src/main.js`
- Modify: `src/styles/global.css`
- Optionally modify: `src/main.tsx` only if it is needed for future parity, but keep the browser entry on `src/main.js`

**What this task does**
- Replace the physics-lab mounting logic with a single-entry classroom shell.
- Render a teacher panel, slide deck, interaction board, quiz area, and summary area.
- Move through the lesson in a fixed order: entry -> narration -> slide -> interaction -> quiz -> correction -> summary.
- Keep the UI state machine small and explicit so there is only one learning path.

- [ ] **Step 1: Define the classroom state machine**

```js
const classroomStates = [
  "idle",
  "introducing",
  "explaining",
  "interacting",
  "quizzing",
  "correcting",
  "summarizing",
  "completed",
];
```

- [ ] **Step 2: Build the classroom shell and the single entry button**

```js
function mountApp() {
  const root = document.getElementById("root");
  root.innerHTML = "";
  root.appendChild(renderClassroomShell());
}
```

- [ ] **Step 3: Render the lesson in fixed sections**

```js
function renderClassroomShell() {
  const shell = el("main", "app-shell");
  shell.append(
    renderHero(),
    renderEntryCard(),
    renderClassroomStage(),
    renderSummaryPanel(),
  );
  return shell;
}
```

- [ ] **Step 4: Wire the linear flow and answer correction**

```js
function advanceFlow(state, event) {
  if (state.phase === "idle" && event.type === "start") return { ...state, phase: "introducing" };
  if (state.phase === "quizzing" && event.type === "correct") return { ...state, phase: "summarizing" };
  if (state.phase === "quizzing" && event.type === "wrong") return { ...state, phase: "correcting" };
  return state;
}
```

- [ ] **Step 5: Verify the app renders in the browser**

Run: `node scripts/build.mjs`
Expected: `Build complete: dist/ is ready`

### Task 4: Add focused tests for the classroom flow and run the full verification pass

**Files:**
- Create: `tests/utils/quiz.test.ts`
- Modify: `tests/app.smoke.test.tsx`
- Modify: any helper test files added in Task 2

**What this task does**
- Verify that the lesson package, answer evaluation, and flow transitions are deterministic.
- Keep tests small and close to the behavior the first version depends on.

- [ ] **Step 1: Add answer evaluation tests**

```ts
import { describe, expect, it } from "vitest";
import { evaluateQuizAnswer } from "../../src/utils/quiz";

describe("evaluateQuizAnswer", () => {
  it("treats the exact fraction as correct", () => {
    const result = evaluateQuizAnswer("3/8", "3/8");
    expect(result.correct).toBe(true);
    expect(result.masteryDelta).toBe(1);
  });
});
```

- [ ] **Step 2: Add a classroom flow test**

```ts
import { describe, expect, it } from "vitest";
import { advanceFlow } from "../../src/utils/classroom";

describe("advanceFlow", () => {
  it("moves from quiz to correction on a wrong answer", () => {
    const next = advanceFlow({ phase: "quizzing" }, { type: "wrong" });
    expect(next.phase).toBe("correcting");
  });
});
```

- [ ] **Step 3: Run the full verification commands**

Run:

```bash
npm test
npm run build
```

Expected:

- `npm test` passes
- `npm run build` passes
- The classroom opens with one entry and a linear lesson flow

## Spec Coverage Check

- Single entry: covered by Task 3
- Linear flow: covered by Task 3 and Task 4
- Knowledge-point learning loop: covered by Tasks 2-4
- TTS/PPT/interaction scaffolding: covered by Task 1 and Task 3, with structure left ready for later AI service integration
- Stability and verification: covered by Task 4

## Notes for Implementation

- Keep the existing physics files untouched unless they are directly required by the new app shell.
- Prefer small helper functions in `src/utils` so the classroom flow can be tested without a browser.
- Do not introduce backend dependencies in the first pass; the first version should run locally as a self-contained front-end app.

