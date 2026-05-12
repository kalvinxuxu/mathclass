# Curriculum Hierarchy Difficulty Bank Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat lesson demo with a Renjiao grade 5 lower-volume fraction unit where each second-level knowledge point generates one classroom package with concept-centered interaction and a 1-5 star question bank.

**Architecture:** Keep the classroom runtime linear by exposing a built `lessons` array, while moving source data into `curriculum` and `lessonPackages`. Add quiz helpers that validate and select questions from `questionBank`, then adapt the UI to render the selected default quiz chain. Existing interaction template resolution remains in place and reads richer knowledge-point metadata.

**Tech Stack:** Vanilla JavaScript ES modules, DOM rendering, Node built-in tests (`node:test` + `node:assert/strict`), existing local server/build scripts.

---

## File Structure

- `src/utils/quiz.js`
  - Own quiz selection and evaluation helpers.
  - Add `DIFFICULTY_LEVELS`, `validateQuestionBank`, `selectDefaultQuizChain`, and chain-aware evaluation helpers.

- `src/data/mathCourse.js`
  - Own curriculum source data and lesson package source data.
  - Export `curriculum`, `lessonPackages`, built `lessons`, `getLessonByIndex`, `getLessonCount`, `getCurriculumUnit`.
  - Keep this in one file for the first sample unit to avoid premature splitting.

- `src/utils/classroom.js`
  - Continue owning classroom state and phase transitions.
  - Update `buildLessonPackage` to preserve curriculum metadata and expose `quizChain`.

- `src/main.js`
  - Render the selected quiz item from `lesson.quizChain`.
  - Add simple next-question flow inside the existing quiz phase.

- `tests/quiz.test.mjs`
  - Cover question bank validation, default selection, and evaluation.

- `tests/classroom.test.mjs`
  - Cover curriculum-to-lesson mapping and seven-lesson ordering.

- `tests/interactionBoard.test.mjs`
  - Cover concept-centered interaction metadata for the fraction unit.

---

### Task 1: Add Difficulty Bank Quiz Helpers

**Files:**
- Modify: `src/utils/quiz.js`
- Modify: `tests/quiz.test.mjs`

- [ ] **Step 1: Write the failing tests**

Replace `tests/quiz.test.mjs` with:

```js
import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import {
  DIFFICULTY_LEVELS,
  evaluateQuizSelection,
  selectDefaultQuizChain,
  validateQuestionBank,
} from "../src/utils/quiz.js";

test("difficulty levels define the 1-5 star scale", () => {
  assert.deepEqual(
    DIFFICULTY_LEVELS.map((level) => level.stars),
    [1, 2, 3, 4, 5],
  );
  assert.equal(DIFFICULTY_LEVELS[0].label, "概念识别");
  assert.equal(DIFFICULTY_LEVELS[4].label, "综合易错");
});

test("validateQuestionBank requires five levels with two questions each", () => {
  const errors = validateQuestionBank(lessons[0].questionBank);

  assert.deepEqual(errors, []);
});

test("selectDefaultQuizChain picks one 1-star, 2-star, and 3-star question", () => {
  const chain = selectDefaultQuizChain(lessons[0].questionBank);

  assert.equal(chain.length, 3);
  assert.deepEqual(chain.map((question) => question.difficulty), [1, 2, 3]);
  assert.equal(chain[0].step, 1);
  assert.equal(chain[2].step, 3);
});

test("evaluateQuizSelection marks the correct option from a selected chain item", () => {
  const chain = selectDefaultQuizChain(lessons[0].questionBank);
  const result = evaluateQuizSelection(chain[0], chain[0].answerIndex);

  assert.equal(result.correct, true);
  assert.equal(result.expectedIndex, chain[0].answerIndex);
  assert.equal(result.feedback, chain[0].explanation);
});

test("evaluateQuizSelection explains wrong answers", () => {
  const chain = selectDefaultQuizChain(lessons[0].questionBank);
  const wrongIndex = chain[0].answerIndex === 0 ? 1 : 0;
  const result = evaluateQuizSelection(chain[0], wrongIndex);

  assert.equal(result.correct, false);
  assert.equal(result.feedback, chain[0].retryHint);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --test tests/quiz.test.mjs
```

Expected: FAIL because `DIFFICULTY_LEVELS`, `validateQuestionBank`, and `selectDefaultQuizChain` do not exist yet, and current lessons still expose only `quiz`.

- [ ] **Step 3: Implement the quiz helpers**

Replace `src/utils/quiz.js` with:

```js
export const DIFFICULTY_LEVELS = Object.freeze([
  Object.freeze({ stars: 1, label: "概念识别" }),
  Object.freeze({ stars: 2, label: "直接套用" }),
  Object.freeze({ stars: 3, label: "轻度变式" }),
  Object.freeze({ stars: 4, label: "多步判断" }),
  Object.freeze({ stars: 5, label: "综合易错" }),
]);

const REQUIRED_QUESTION_FIELDS = [
  "id",
  "difficulty",
  "difficultyLabel",
  "skillTarget",
  "misconception",
  "prompt",
  "options",
  "answerIndex",
  "explanation",
  "retryHint",
];

function hasOwn(object, key) {
  return Object.hasOwn(object, key);
}

export function validateQuestionBank(questionBank) {
  const errors = [];

  if (!questionBank || typeof questionBank !== "object") {
    return ["questionBank must be an object"];
  }

  for (const level of DIFFICULTY_LEVELS) {
    const questions = questionBank[level.stars];
    if (!Array.isArray(questions)) {
      errors.push(`difficulty ${level.stars} must be an array`);
      continue;
    }

    if (questions.length !== 2) {
      errors.push(`difficulty ${level.stars} must contain exactly 2 questions`);
    }

    questions.forEach((question, index) => {
      for (const field of REQUIRED_QUESTION_FIELDS) {
        if (!hasOwn(question, field)) {
          errors.push(`difficulty ${level.stars} question ${index + 1} missing ${field}`);
        }
      }

      if (question.difficulty !== level.stars) {
        errors.push(`difficulty ${level.stars} question ${index + 1} has mismatched difficulty`);
      }

      if (!Array.isArray(question.options) || question.options.length < 2) {
        errors.push(`difficulty ${level.stars} question ${index + 1} must have at least 2 options`);
      }

      if (
        Number.isInteger(question.answerIndex) === false ||
        question.answerIndex < 0 ||
        question.answerIndex >= (question.options?.length || 0)
      ) {
        errors.push(`difficulty ${level.stars} question ${index + 1} has invalid answerIndex`);
      }
    });
  }

  return errors;
}

export function selectDefaultQuizChain(questionBank) {
  return [1, 2, 3].map((difficulty, index) => ({
    ...questionBank[difficulty][0],
    step: index + 1,
  }));
}

export function evaluateQuizSelection(quiz, selectedIndex) {
  const correct = selectedIndex === quiz.answerIndex;

  return {
    correct,
    selectedIndex,
    expectedIndex: quiz.answerIndex,
    feedback: correct ? quiz.explanation : quiz.retryHint,
  };
}
```

- [ ] **Step 4: Run test to confirm the helper API exists but data still fails**

Run:

```bash
node --test tests/quiz.test.mjs
```

Expected: FAIL because `lessons[0].questionBank` is still missing. This confirms the helper layer is ready for the data migration.

- [ ] **Step 5: Commit**

```bash
git add src/utils/quiz.js tests/quiz.test.mjs
git commit -m "feat: add difficulty bank quiz helpers"
```

---

### Task 2: Migrate Course Data to Curriculum and Seven Fraction Packages

**Files:**
- Modify: `src/data/mathCourse.js`
- Modify: `tests/classroom.test.mjs`
- Modify: `tests/interactionBoard.test.mjs`

- [ ] **Step 1: Write the failing classroom tests**

In `tests/classroom.test.mjs`, update the first test and add a curriculum test:

```js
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
  const pkg = buildLessonPackage(lessons[0]);
  assert.equal(pkg.curriculumId, "renjiao-grade5-volume2");
  assert.equal(pkg.unitId, "fraction-meaning-and-properties");
  assert.equal(pkg.knowledgePointId, "fraction-meaning");
  assert.equal(pkg.slides.length, 3);
  assert.equal(pkg.slides[0].order, 1);
  assert.equal(pkg.interaction.conceptAction.includes("平均分"), true);
  assert.equal(pkg.questionBank[1].length, 2);
  assert.equal(pkg.quizChain.length, 3);
  assert.equal(pkg.narrationTimeline.length, 3);
  assert.equal(lessons.length, 7);
});
```

Update the import in `tests/classroom.test.mjs`:

```js
import { getCurriculumUnit, lessons } from "../src/data/mathCourse.js";
```

- [ ] **Step 2: Write the failing interaction tests**

Replace `tests/interactionBoard.test.mjs` with:

```js
import assert from "node:assert/strict";
import test from "node:test";

import { lessons } from "../src/data/mathCourse.js";
import {
  createInteractionConfig,
  getInteractionTemplateLabel,
  resolveInteractionTemplate,
} from "../src/utils/interactionBoard.js";

test("resolveInteractionTemplate uses the lesson default template", () => {
  const result = resolveInteractionTemplate(lessons[0]);

  assert.equal(result.templateKey, "fraction-bar");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "分数条");
});

test("resolveInteractionTemplate accepts a manual override when allowed", () => {
  const result = resolveInteractionTemplate(lessons[0], "number-line");

  assert.equal(result.templateKey, "number-line");
  assert.equal(getInteractionTemplateLabel(result.templateKey), "数轴");
});

test("lesson interactions are centered on concept actions", () => {
  const conceptActions = lessons.map((lesson) => lesson.interaction.conceptAction);

  assert.equal(conceptActions.length, 7);
  assert.equal(conceptActions.every((action) => typeof action === "string" && action.length > 0), true);
  assert.equal(conceptActions[3].includes("分子和分母"), true);
  assert.equal(conceptActions[5].includes("同分母"), true);
});

test("createInteractionConfig fills shared board fields", () => {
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

- [ ] **Step 3: Run tests to verify they fail**

Run:

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs
```

Expected: FAIL because `getCurriculumUnit`, seven lessons, and question banks do not exist yet.

- [ ] **Step 4: Replace course data with curriculum and package builder**

Replace `src/data/mathCourse.js` with a module that follows this exact structure:

```js
import { createInteractionConfig } from "../utils/interactionBoard.js";
import { selectDefaultQuizChain, validateQuestionBank } from "../utils/quiz.js";

const interaction = (config) => createInteractionConfig(config);

const difficultyLabels = {
  1: "概念识别",
  2: "直接套用",
  3: "轻度变式",
  4: "多步判断",
  5: "综合易错",
};

function question(id, difficulty, skillTarget, misconception, prompt, options, answerIndex, explanation, retryHint) {
  return {
    id,
    difficulty,
    difficultyLabel: difficultyLabels[difficulty],
    skillTarget,
    misconception,
    prompt,
    options,
    answerIndex,
    explanation,
    retryHint,
  };
}

function bank(prefix, skillTarget, misconception, promptsByDifficulty) {
  return Object.fromEntries(
    Object.entries(promptsByDifficulty).map(([difficulty, entries]) => [
      difficulty,
      entries.map((entry, index) =>
        question(
          `${prefix}-${difficulty}-${index + 1}`,
          Number(difficulty),
          skillTarget,
          misconception,
          entry.prompt,
          entry.options,
          entry.answerIndex,
          entry.explanation,
          entry.retryHint,
        ),
      ),
    ]),
  );
}

export const curriculum = {
  id: "renjiao-grade5-volume2",
  publisher: "人教版",
  subject: "math",
  grade: 5,
  volume: "下册",
  units: [
    {
      id: "fraction-meaning-and-properties",
      title: "分数的意义和性质",
      sequence: 1,
      overview: "理解分数的意义，掌握分数与除法、分类、基本性质、约分、通分和小数互化。",
      knowledgePoints: [
        { id: "fraction-meaning", title: "分数的意义", sequence: 1, objective: "理解分数表示把单位“1”平均分后的一部分或几部分。", lessonPackageId: "fraction-meaning" },
        { id: "fraction-division", title: "分数与除法", sequence: 2, objective: "理解两个整数相除可以用分数表示。", lessonPackageId: "fraction-division" },
        { id: "proper-improper-fraction", title: "真分数和假分数", sequence: 3, objective: "能根据分子和分母的大小判断真分数和假分数。", lessonPackageId: "proper-improper-fraction" },
        { id: "fraction-basic-property", title: "分数的基本性质", sequence: 4, objective: "理解分子和分母同时乘或除以同一个不为 0 的数，分数大小不变。", lessonPackageId: "fraction-basic-property" },
        { id: "fraction-reduction", title: "约分", sequence: 5, objective: "能把分数化成和它相等但分子分母较小的分数。", lessonPackageId: "fraction-reduction" },
        { id: "common-denominator", title: "通分", sequence: 6, objective: "能把异分母分数化成同分母分数。", lessonPackageId: "common-denominator" },
        { id: "fraction-decimal-conversion", title: "分数和小数的互化", sequence: 7, objective: "能在分数和小数之间进行互化。", lessonPackageId: "fraction-decimal-conversion" },
      ],
    },
  ],
};

const sharedMeta = {
  curriculumId: "renjiao-grade5-volume2",
  unitId: "fraction-meaning-and-properties",
};

export const lessonPackages = [
  {
    ...sharedMeta,
    id: "fraction-meaning",
    knowledgePointId: "fraction-meaning",
    title: "分数的意义",
    focus: "理解单位“1”、平均分、分子和分母的含义。",
    teacherGoal: "帮助学生从整体和部分的关系理解分数。",
    objective: "能用分数表示平均分后的部分，并说出分子分母的含义。",
    narration: [
      "今天我们学习分数的意义。分数一定和平均分有关。",
      "把一个整体看作单位“1”，平均分成几份，分母就写几。",
      "取其中几份，分子就写几。分数表示的是部分和整体的关系。",
    ],
    slides: [
      { title: "单位“1”", body: "一个蛋糕、一条线段或一组物体，都可以看作单位“1”。", note: "先确定整体，再看部分。" },
      { title: "平均分", body: "只有平均分，才能用分数准确表示每一份。", note: "没有平均分，就不能直接写分数。" },
      { title: "分子和分母", body: "分母表示平均分成几份，分子表示取了几份。", note: "先看分母，再看分子。" },
    ],
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      conceptAction: "把单位“1”平均分，再选择其中几份。",
      prompt: "先确认整条分数条是单位“1”，再点亮其中 3 份。",
      hint: "分母看总份数，分子看取了几份。",
      label: "3/8",
    }),
    questionBank: bank("fraction-meaning", "用分数表示平均分后的部分", "混淆分子和分母", {
      1: [
        { prompt: "分数中的分母表示什么？", options: ["平均分成几份", "取了几份", "还剩几份", "一共有几个整体"], answerIndex: 0, explanation: "分母表示单位“1”被平均分成几份。", retryHint: "先想分母在横线下面，它表示总份数。" },
        { prompt: "分数中的分子表示什么？", options: ["取了几份", "平均分成几份", "每份有多大", "整体有几个"], answerIndex: 0, explanation: "分子表示取了其中几份。", retryHint: "分子在横线上面，表示已经取的份数。" },
      ],
      2: [
        { prompt: "把一个整体平均分成 6 份，取其中 5 份，写成分数是？", options: ["5/6", "6/5", "1/6", "5/1"], answerIndex: 0, explanation: "平均分成 6 份，取 5 份，就是 5/6。", retryHint: "总份数写在下面，取的份数写在上面。" },
        { prompt: "把一条线段平均分成 9 份，取其中 2 份，写成分数是？", options: ["2/9", "9/2", "7/9", "2/7"], answerIndex: 0, explanation: "分母是 9，分子是 2。", retryHint: "先找平均分成几份，再找取了几份。" },
      ],
      3: [
        { prompt: "一盒彩笔有 12 支，平均分成 4 组，取 1 组，可以用哪个分数表示？", options: ["1/4", "4/1", "3/12", "1/12"], answerIndex: 0, explanation: "平均分成 4 组，取 1 组，就是 1/4。", retryHint: "这里的单位“1”是一盒彩笔，不是一支彩笔。" },
        { prompt: "把 10 个苹果平均分成 5 份，取 2 份，取走的是整体的几分之几？", options: ["2/5", "5/2", "2/10", "5/10"], answerIndex: 0, explanation: "按 5 份来看，取 2 份就是 2/5。", retryHint: "题目问的是几份中的几份，不是几个苹果。" },
      ],
      4: [
        { prompt: "把同一个整体平均分成 8 份取 4 份，和平均分成 4 份取 2 份，表示的大小怎样？", options: ["一样大", "4/8 大", "2/4 大", "不能比较"], answerIndex: 0, explanation: "4/8 和 2/4 都表示整体的一半。", retryHint: "可以想一想两种取法是不是都取了整体的一半。" },
        { prompt: "一个图形被分成 5 份但每份大小不同，涂了 2 份，可以直接写成 2/5 吗？", options: ["不能", "能", "一定是 3/5", "一定是 5/2"], answerIndex: 0, explanation: "分数要求平均分，每份大小不同不能直接写成 2/5。", retryHint: "分数的前提是平均分。" },
      ],
      5: [
        { prompt: "小明说：只要涂了 3 块，就是 3/8。这个说法对吗？", options: ["不一定，要看是否平均分成 8 份", "一定对", "一定是 8/3", "只要有 8 块就对"], answerIndex: 0, explanation: "要先确定单位“1”是否平均分成 8 份。", retryHint: "分数要同时看整体、平均分和取的份数。" },
        { prompt: "同样取 3 份，为什么有时是 3/4，有时是 3/8？", options: ["因为平均分的总份数不同", "因为分子不同", "因为取法一定错了", "因为 3 不能做分子"], answerIndex: 0, explanation: "分母取决于单位“1”平均分成的总份数。", retryHint: "同样取 3 份，也要看整体被平均分成几份。" },
      ],
    }),
    summary: "你已经能从单位“1”、平均分、分子和分母理解分数。",
    masteryHint: "记住：分母表示平均分成几份，分子表示取了几份。",
    nextPreview: "下一课学习分数与除法。",
  },
];

function assertValidPackages(packages) {
  for (const lesson of packages) {
    const errors = validateQuestionBank(lesson.questionBank);
    if (errors.length > 0) {
      throw new Error(`${lesson.id} has invalid questionBank: ${errors.join("; ")}`);
    }
  }
}

function buildLessonsFromCurriculum() {
  const packageById = new Map(lessonPackages.map((lesson) => [lesson.id, lesson]));
  const unit = getCurriculumUnit("fraction-meaning-and-properties");
  return unit.knowledgePoints.map((point) => {
    const lesson = packageById.get(point.lessonPackageId);
    if (!lesson) {
      throw new Error(`Missing lesson package: ${point.lessonPackageId}`);
    }
    return {
      ...lesson,
      sequence: point.sequence,
      objective: lesson.objective || point.objective,
      quizChain: selectDefaultQuizChain(lesson.questionBank),
    };
  });
}

export function getCurriculumUnit(unitId) {
  return curriculum.units.find((unit) => unit.id === unitId) || null;
}

assertValidPackages(lessonPackages);

export const lessons = buildLessonsFromCurriculum();

export function getLessonByIndex(index) {
  const safeIndex = Math.min(Math.max(index, 0), lessons.length - 1);
  return lessons[safeIndex] || lessons[0];
}

export function getLessonCount() {
  return lessons.length;
}
```

Then add six complete package objects after `fraction-meaning`. Use the content matrix in Appendix A to fill each package. Each package must contain 3 narration lines, 3 slides, the listed `conceptAction`, and 10 concrete multiple-choice questions.

- `fraction-division`: `templateKey: "problem-map"`, concept action contains `a ÷ b` and `a/b`.
- `proper-improper-fraction`: `templateKey: "number-line"`, concept action compares fractions with `1`.
- `fraction-basic-property`: `templateKey: "fraction-bar"`, concept action contains `分子和分母同时乘或除以同一个不为 0 的数`.
- `fraction-reduction`: `templateKey: "problem-map"`, concept action contains `公因数` and `化简`.
- `common-denominator`: `templateKey: "problem-map"`, concept action contains `同分母`.
- `fraction-decimal-conversion`: `templateKey: "number-line"`, concept action contains `分数、除法、小数`.

For each of the six packages, create the `questionBank` with 5 keys and 2 concrete multiple-choice questions per key. The prompts must be about that package's own knowledge point. The first three levels should be suitable for default classroom use, and levels 4-5 should include judgment, comparison, or misconception checks.

- [ ] **Step 5: Run tests to confirm data shape**

Run:

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/data/mathCourse.js tests/classroom.test.mjs tests/interactionBoard.test.mjs
git commit -m "feat: add fraction curriculum lesson packages"
```

---

### Task 3: Update Classroom Package Normalization for Quiz Chains

**Files:**
- Modify: `src/utils/classroom.js`
- Modify: `tests/classroom.test.mjs`

- [ ] **Step 1: Add a failing assertion**

In `tests/classroom.test.mjs`, inside `buildLessonPackage normalizes fraction unit lesson content`, add:

```js
assert.deepEqual(pkg.quizChain.map((question) => question.step), [1, 2, 3]);
assert.deepEqual(pkg.quizChain.map((question) => question.difficulty), [1, 2, 3]);
assert.equal(pkg.quiz.question, pkg.quizChain[0].prompt);
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
node --test tests/classroom.test.mjs
```

Expected: FAIL because `buildLessonPackage` does not expose legacy-compatible `quiz` from the selected chain.

- [ ] **Step 3: Update `buildLessonPackage`**

In `src/utils/classroom.js`, replace `buildLessonPackage` with:

```js
export function buildLessonPackage(lesson) {
  const narrationTimeline = lesson.slides.map((slide, index) => ({
    index,
    title: slide.title,
    text: lesson.narration[index] || slide.body,
  }));
  const quizChain = Array.isArray(lesson.quizChain) ? lesson.quizChain : [];
  const firstQuiz = quizChain[0];

  return {
    ...lesson,
    narration: [...lesson.narration],
    slides: lesson.slides.map((slide, index) => ({
      ...slide,
      order: index + 1,
    })),
    quizChain,
    quiz: firstQuiz
      ? {
          question: firstQuiz.prompt,
          options: firstQuiz.options,
          answerIndex: firstQuiz.answerIndex,
          explanation: firstQuiz.explanation,
          retryHint: firstQuiz.retryHint,
          difficulty: firstQuiz.difficulty,
          difficultyLabel: firstQuiz.difficultyLabel,
          skillTarget: firstQuiz.skillTarget,
          misconception: firstQuiz.misconception,
        }
      : lesson.quiz,
    narrationTimeline,
  };
}
```

- [ ] **Step 4: Run the test**

Run:

```bash
node --test tests/classroom.test.mjs
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/classroom.js tests/classroom.test.mjs
git commit -m "feat: normalize quiz chains in classroom packages"
```

---

### Task 4: Render Multi-Step Quiz Chain in the Classroom UI

**Files:**
- Modify: `src/utils/classroom.js`
- Modify: `src/main.js`
- Modify: `tests/classroom.test.mjs`

- [ ] **Step 1: Write failing state tests**

In `tests/classroom.test.mjs`, add:

```js
test("quiz chain state advances through selected questions", () => {
  let state = createClassroomState();

  assert.equal(state.quizStepIndex, 0);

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
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --test tests/classroom.test.mjs
```

Expected: FAIL because `quizStepIndex` and `next-quiz-question` do not exist.

- [ ] **Step 3: Update classroom state transitions**

In `src/utils/classroom.js`, add `quizStepIndex: 0` to `createClassroomState`.

In the `advanceFlow` switch:

- In `enter-quiz`, set `quizStepIndex: 0`.
- In `retry-quiz`, keep `quizStepIndex` unchanged.
- In `next-lesson`, reset `quizStepIndex: 0`.
- Add this case:

```js
case "next-quiz-question":
  if (state.quizStepIndex >= event.quizLength - 1) {
    return {
      ...state,
      phase: "summarizing",
      selectedQuizIndex: null,
      lastQuizResult: null,
    };
  }
  return {
    ...state,
    quizStepIndex: state.quizStepIndex + 1,
    selectedQuizIndex: null,
    lastQuizResult: null,
  };
```

Update `submit-quiz` so a correct answer does not immediately summarize when there are more quiz questions:

```js
case "submit-quiz": {
  const nextAttempt = state.quizAttempt + 1;
  if (event.correct && event.hasMoreQuizQuestions) {
    return {
      ...state,
      quizAttempt: nextAttempt,
      lastQuizResult: event.result,
    };
  }

  return event.correct
    ? {
        ...state,
        phase: "summarizing",
        quizAttempt: nextAttempt,
        lastQuizResult: event.result,
        lessonResults: [
          ...state.lessonResults,
          {
            lessonIndex: state.lessonIndex,
            correct: true,
            quizAttempt: nextAttempt,
          },
        ],
        completedLessons: state.completedLessons.includes(state.lessonIndex)
          ? state.completedLessons
          : [...state.completedLessons, state.lessonIndex],
      }
    : {
        ...state,
        phase: "correcting",
        quizAttempt: nextAttempt,
        lastQuizResult: event.result,
      };
}
```

- [ ] **Step 4: Update `src/main.js` quiz rendering and events**

Where the current lesson package is built, use:

```js
const lessonPackage = buildLessonPackage(getCurrentLesson());
const quizChain = lessonPackage.quizChain.length > 0 ? lessonPackage.quizChain : [lessonPackage.quiz];
const activeQuiz = quizChain[Math.min(state.quizStepIndex, quizChain.length - 1)];
const hasMoreQuizQuestions = state.quizStepIndex < quizChain.length - 1;
```

When rendering quiz text, replace references to `lessonPackage.quiz.question` with:

```js
activeQuiz.prompt || activeQuiz.question
```

Render a small difficulty line:

```html
<p class="quiz-card__meta">${activeQuiz.difficulty || 1} 星 · ${activeQuiz.difficultyLabel || "概念识别"}</p>
```

When evaluating:

```js
const result = evaluateQuizSelection(activeQuiz, selectedIndex);
setState(advanceFlow(state, {
  type: "submit-quiz",
  correct: result.correct,
  result,
  hasMoreQuizQuestions,
}));
```

After a correct answer with more questions, render a button:

```html
<button type="button" class="primary-action" data-action="next-quiz-question">下一题</button>
```

In the click handler:

```js
if (action === "next-quiz-question") {
  setState(advanceFlow(state, { type: "next-quiz-question", quizLength: quizChain.length }));
  return;
}
```

- [ ] **Step 5: Run tests**

Run:

```bash
npm test
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/utils/classroom.js src/main.js tests/classroom.test.mjs
git commit -m "feat: render quiz chain by difficulty"
```

---

### Task 5: Update Documentation and Smoke Checks

**Files:**
- Modify: `docs/development-guide.md`
- Modify: `scripts/smoke.mjs`

- [ ] **Step 1: Update development guide**

In `docs/development-guide.md`, update the current progress section so it says:

```md
项目当前已经完成了基础闭环，并开始向教材同步结构升级：

- 单入口课堂已经成型
- TTS 语音已接入
- 支持课前预生成
- 交互看板已经升级为过程演示板
- 课程数据正在迁移为“教材 -> 单元 -> 二级知识点 -> 课堂包”
- 首个标准样板单元是人教版五年级下册“分数的意义和性质”
- 每个二级知识点会拥有 1-5 星题库，每星 2 道题
```

- [ ] **Step 2: Update smoke check**

Ensure `scripts/smoke.mjs` includes these files:

```js
const files = [
  "index.html",
  "server.mjs",
  ".env.example",
  "src/main.js",
  "src/data/mathCourse.js",
  "src/services/tts.js",
  "src/utils/quiz.js",
  "src/utils/classroom.js",
  "src/utils/interactionBoard.js",
  "docs/superpowers/specs/2026-05-11-curriculum-hierarchy-design.md",
];
```

- [ ] **Step 3: Run verification**

Run:

```bash
npm test
npm run build
```

Expected:

```text
tests pass
Build complete: dist/ is ready
```

- [ ] **Step 4: Commit**

```bash
git add docs/development-guide.md scripts/smoke.mjs
git commit -m "docs: describe fraction unit curriculum standard"
```

---

## Self-Review

- Spec coverage:
  - Textbook hierarchy: Task 2.
  - Seven fraction knowledge points: Task 2.
  - Concept-centered interaction: Task 2 and interaction tests.
  - 1-5 star bank with two questions per level: Task 1 and Task 2.
  - Default classroom quiz from bank: Task 1, Task 3, Task 4.
  - Linear runtime preserved: Task 3 and Task 4.
  - Tests: all tasks include focused test steps.

- Placeholder scan:
  - The plan has no `TBD` or `TODO`.
  - Task 2 points to Appendix A for concrete package content, so execution does not depend on open-ended content invention.

- Type consistency:
  - `questionBank`, `quizChain`, `difficulty`, `difficultyLabel`, `skillTarget`, `misconception`, `conceptAction`, `getCurriculumUnit`, and `selectDefaultQuizChain` use the same names across tasks.

---

## Appendix A: Remaining Fraction Package Content Matrix

Use this matrix to write the six package objects in `src/data/mathCourse.js`. Keep the code shape identical to `fraction-meaning`.

### `fraction-division`

- `title`: `分数与除法`
- `focus`: `理解两个整数相除可以用分数表示。`
- `teacherGoal`: `帮助学生看清被除数、除数和分数中分子、分母的对应关系。`
- `objective`: `能把 a ÷ b 写成 a/b，并知道 b 不能为 0。`
- `templateKey`: `problem-map`
- `rows`: `1`
- `columns`: `3`
- `targetCount`: `3`
- `conceptAction`: `把 a ÷ b 与 a/b 连接起来，理解被除数作分子、除数作分母。`
- `prompt`: `按顺序点亮：被除数、除号、除数，观察它们怎样变成分数。`
- `hint`: `被除数写在分子位置，除数写在分母位置。`
- `cellLabels`: `["被除数 a", "除号 ÷", "除数 b"]`
- `narration`: `["分数和除法有直接关系。", "两个整数相除，如果不能整除，也可以用分数表示结果。", "a 除以 b 可以写成 a/b，其中 b 不能为 0。"]`
- `slides`: `["除法也能表示份数关系", "被除数和分子对应", "除数和分母对应"]`
- `questionBank` prompts:
  - 1 star: `4 ÷ 5 可以写成哪个分数？` answer `4/5`; `a ÷ b 写成分数时，谁作分母？` answer `b`
  - 2 star: `7 ÷ 9 可以写成？` answer `7/9`; `3/8 可以看作哪个除法算式？` answer `3 ÷ 8`
  - 3 star: `把 2 米彩带平均分给 5 人，每人是几米？` answer `2/5 米`; `5 个苹果平均分给 6 人，每人分到几个苹果？` answer `5/6 个`
  - 4 star: `判断：8 ÷ 3 可以写成 3/8。` answer `错`; `2/7 中的 7 对应除法里的什么？` answer `除数`
  - 5 star: `小明说 0 不能作分母，所以 5 ÷ 0 可以写成 5/0。对吗？` answer `不对，除数和分母都不能为 0`; `把 3 千克平均分成 4 份和 3 ÷ 4 的关系是？` answer `每份是 3/4 千克`

### `proper-improper-fraction`

- `title`: `真分数和假分数`
- `focus`: `根据分子和分母的大小判断分数与 1 的关系。`
- `teacherGoal`: `帮助学生用数轴或分数条看懂真分数小于 1，假分数大于或等于 1。`
- `objective`: `能判断真分数和假分数，并能说明判断理由。`
- `templateKey`: `number-line`
- `rows`: `1`
- `columns`: `6`
- `targetCount`: `4`
- `conceptAction`: `把分数放到数轴上，与 1 比较，判断是真分数还是假分数。`
- `prompt`: `观察分数在 1 的左边、右边还是正好等于 1。`
- `hint`: `分子小于分母是真分数，分子大于或等于分母是假分数。`
- `cellLabels`: `["0", "1/4", "2/4", "3/4", "4/4", "5/4"]`
- `narration`: `["真分数和假分数都可以通过和 1 比较来理解。", "分子比分母小，分数小于 1，叫真分数。", "分子大于或等于分母，分数大于或等于 1，叫假分数。"]`
- `slides`: `["和 1 比较", "真分数", "假分数"]`
- `questionBank` prompts:
  - 1 star: `3/5 是真分数还是假分数？` answer `真分数`; `5/5 是真分数还是假分数？` answer `假分数`
  - 2 star: `下面哪个是真分数？` answer `4/7`; `下面哪个是假分数？` answer `9/8`
  - 3 star: `7/6 和 1 比较，结果怎样？` answer `大于 1`; `2/9 为什么是真分数？` answer `分子小于分母`
  - 4 star: `把 8/8、3/8、11/8 按小于 1、等于 1、大于 1 分类。` answer `3/8 小于 1，8/8 等于 1，11/8 大于 1`; `判断：假分数一定比 1 大。` answer `错，也可能等于 1`
  - 5 star: `小明说 6/6 是真分数，因为分子不比分母大。对吗？` answer `不对，分子等于分母是假分数`; `一个分数的分子比分母大 1，它一定是什么分数？` answer `假分数`

### `fraction-basic-property`

- `title`: `分数的基本性质`
- `focus`: `理解分子和分母同时乘或除以同一个不为 0 的数，分数大小不变。`
- `teacherGoal`: `帮助学生从等值分数中看见大小不变的原因。`
- `objective`: `能用分数的基本性质判断和生成相等分数。`
- `templateKey`: `fraction-bar`
- `rows`: `1`
- `columns`: `8`
- `targetCount`: `4`
- `conceptAction`: `分子和分母同时乘或除以同一个不为 0 的数，观察分数大小不变。`
- `prompt`: `比较 1/2 和 4/8，观察份数变多但涂色大小不变。`
- `hint`: `必须分子和分母同时做同样的乘除变化。`
- `narration`: `["有些分数写法不同，但表示的大小相同。", "分子和分母同时乘同一个不为 0 的数，分数大小不变。", "分子和分母同时除以同一个不为 0 的数，分数大小也不变。"]`
- `slides`: `["等值分数", "同时乘", "同时除"]`
- `questionBank` prompts:
  - 1 star: `分数的基本性质要求分子和分母怎样变化？` answer `同时乘或除以同一个不为 0 的数`; `1/2 和 2/4 的大小怎样？` answer `相等`
  - 2 star: `1/3 的分子分母同时乘 2，得到？` answer `2/6`; `6/8 的分子分母同时除以 2，得到？` answer `3/4`
  - 3 star: `下面哪个分数和 2/5 相等？` answer `4/10`; `3/4 = ?/8` answer `6`
  - 4 star: `判断：分子加 2，分母也加 2，分数大小不变。` answer `错`; `12/16 和 3/4 是否相等？` answer `相等`
  - 5 star: `小明把 2/3 变成 4/5，说分子分母都变大了所以相等。对吗？` answer `不对，不是同时乘同一个数`; `为什么 5/10、1/2、3/6 可以表示同样大小？` answer `都能用基本性质转化为 1/2`

### `fraction-reduction`

- `title`: `约分`
- `focus`: `把分数化成和它相等但分子分母较小的分数。`
- `teacherGoal`: `帮助学生通过公因数理解约分，而不是机械变小。`
- `objective`: `能找公因数并把分数约成最简分数。`
- `templateKey`: `problem-map`
- `rows`: `1`
- `columns`: `4`
- `targetCount`: `4`
- `conceptAction`: `找分子和分母的公因数，并同时除以公因数完成化简。`
- `prompt`: `按顺序点亮：找公因数、同时除、得到等值分数、检查最简。`
- `hint`: `约分不能只除分子或只除分母。`
- `cellLabels`: `["找公因数", "同时除", "等值", "最简"]`
- `narration`: `["约分是把一个分数化成更简单的等值分数。", "约分时要找分子和分母的公因数。", "分子和分母同时除以同一个公因数，分数大小不变。"]`
- `slides`: `["为什么要约分", "找公因数", "最简分数"]`
- `questionBank` prompts:
  - 1 star: `约分时分数的大小会变吗？` answer `不变`; `约分要同时除以什么？` answer `公因数`
  - 2 star: `6/8 约分为最简分数是？` answer `3/4`; `10/15 约分为最简分数是？` answer `2/3`
  - 3 star: `12/18 可以先同时除以 6，得到？` answer `2/3`; `下面哪个和 8/12 相等且更简？` answer `2/3`
  - 4 star: `判断：9/12 约分成 3/4，大小不变。` answer `对`; `15/20 先除以 5 后是否最简？` answer `是，得到 3/4`
  - 5 star: `小明把 6/9 约成 6/3，对吗？` answer `不对，只改了分母`; `为什么 12/16 不能只写成 6/16？` answer `没有分子分母同时除以同一个数`

### `common-denominator`

- `title`: `通分`
- `focus`: `把异分母分数化成同分母分数。`
- `teacherGoal`: `帮助学生理解通分是为了比较或计算，分数大小不变。`
- `objective`: `能找到公分母，并把两个分数转化成同分母分数。`
- `templateKey`: `problem-map`
- `rows`: `1`
- `columns`: `4`
- `targetCount`: `4`
- `conceptAction`: `把两个异分母分数转化为同分母分数，同时保持分数大小不变。`
- `prompt`: `按顺序点亮：找公分母、转化第一个分数、转化第二个分数、比较或计算。`
- `hint`: `通分改变写法，不改变分数大小。`
- `cellLabels`: `["找公分母", "转化一", "转化二", "比较"]`
- `narration`: `["通分是把分母不同的分数变成分母相同的分数。", "通分时要用分数的基本性质保持大小不变。", "同分母以后，就更容易比较大小或进行计算。"]`
- `slides`: `["为什么通分", "找公分母", "保持大小不变"]`
- `questionBank` prompts:
  - 1 star: `通分后两个分数的什么相同？` answer `分母`; `通分会改变原分数大小吗？` answer `不会`
  - 2 star: `1/2 和 1/3 通分，可以变成？` answer `3/6 和 2/6`; `2/5 和 1/10 通分，可以用哪个公分母？` answer `10`
  - 3 star: `把 3/4 通分成分母是 8 的分数，得到？` answer `6/8`; `把 2/3 和 1/6 通分后是？` answer `4/6 和 1/6`
  - 4 star: `通分后比较 3/4 和 5/8，哪个大？` answer `3/4`; `判断：1/2 和 2/3 通分成 3/6 和 4/6。` answer `对`
  - 5 star: `小明把 1/2 和 1/3 通分成 1/6 和 1/6，对吗？` answer `不对，分子也要按基本性质变化`; `为什么通分时不能只把分母改成一样？` answer `会改变分数大小`

### `fraction-decimal-conversion`

- `title`: `分数和小数的互化`
- `focus`: `理解分数、小数和除法之间的转化关系。`
- `teacherGoal`: `帮助学生把分数看成除法，用除法得到小数，也能把有限小数写成分数。`
- `objective`: `能进行常见分数和有限小数的互化。`
- `templateKey`: `number-line`
- `rows`: `1`
- `columns`: `6`
- `targetCount`: `3`
- `conceptAction`: `在分数、除法、小数三种表示之间转换，理解它们表示同一个数。`
- `prompt`: `观察 1/2、1 ÷ 2、0.5 在数轴上的同一个位置。`
- `hint`: `分数化小数可以用分子除以分母。`
- `cellLabels`: `["0", "0.25", "0.5", "0.75", "1", "1.25"]`
- `narration`: `["分数和小数可以互相转化。", "分数化小数时，可以用分子除以分母。", "有限小数化分数时，可以先写成十分之几、百分之几，再约分。"]`
- `slides`: `["分数化小数", "小数化分数", "同一个数的不同写法"]`
- `questionBank` prompts:
  - 1 star: `1/2 化成小数是？` answer `0.5`; `0.25 可以先写成哪个分数？` answer `25/100`
  - 2 star: `3/4 化成小数是？` answer `0.75`; `0.6 化成分数并约分是？` answer `3/5`
  - 3 star: `2/5 化成小数，可以计算哪个除法？` answer `2 ÷ 5`; `0.125 可以写成？` answer `1/8`
  - 4 star: `比较 0.7 和 3/5，哪个大？` answer `0.7`; `判断：0.4 = 4/10 = 2/5。` answer `对`
  - 5 star: `小明说 0.35 = 35/10。对吗？` answer `不对，0.35 是 35/100`; `为什么 1/4、0.25、25/100 表示同一个数？` answer `它们可以互相转化且大小相等`

