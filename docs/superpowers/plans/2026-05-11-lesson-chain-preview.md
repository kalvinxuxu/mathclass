# Lesson Chain Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Update the static classroom preview so each knowledge point drives its own three-step quiz chain and a matching interaction board sequence.

**Architecture:** Keep all preview data inside a single standalone HTML file so it remains independent from the app server. Model each lesson as a compact knowledge-point package with one interaction prompt and three progressively harder quiz items; render the classroom preview from those packages so the board and quiz sections stay synchronized.

**Tech Stack:** HTML, CSS, vanilla JavaScript.

---

### Task 1: Model a knowledge-point quiz chain in the static preview

**Files:**
- Modify: `preview.html`

- [ ] **Step 1: Write the failing test**

```html
<!-- Conceptual check for the preview data model:
     each lesson must expose exactly one board prompt and three quiz steps. -->
<script>
  const lesson = {
    title: "分数的意义",
    boardPrompt: "先看整体，再看部分。",
    quizChain: [
      { prompt: "基础题" },
      { prompt: "迁移题" },
      { prompt: "综合题" },
    ],
  };
  console.assert(lesson.quizChain.length === 3, "quizChain must contain three progressive questions");
</script>
```

- [ ] **Step 2: Run the check to verify the current preview does not support the new structure**

Run: open `preview.html` and confirm the current quiz section still repeats a single question instead of using a three-step chain.

- [ ] **Step 3: Write the minimal implementation**

```html
<script>
  const lessons = [
    {
      title: "分数的意义",
      boardPrompt: "把一个整体平均分成 8 份，先点亮 3 份。",
      interactionChain: [
        { step: 1, prompt: "你先看到的是整体还是部分？", focus: "整体" },
        { step: 2, prompt: "3/8 表示什么？", focus: "3 份" },
        { step: 3, prompt: "如果再增加 1 份，分数会怎么变？", focus: "4/8" },
      ],
      quizChain: [
        {
          step: 1,
          prompt: "把一个整体平均分成 8 份，取其中 3 份，正确表示是？",
          options: ["3/5", "3/8", "8/3"],
          answerIndex: 1,
          explanation: "分母 8 表示平均分成 8 份，分子 3 表示取其中 3 份。",
        },
        {
          step: 2,
          prompt: "把一个蛋糕平均分成 6 份，取其中 2 份，正确表示是？",
          options: ["2/6", "6/2", "2/8"],
          answerIndex: 0,
          explanation: "同样先看分成几份，再看取了几份。",
        },
        {
          step: 3,
          prompt: "如果已经点亮 4 份，整条分数条一共 8 份，那么当前分数是？",
          options: ["4/8", "8/4", "3/8"],
          answerIndex: 0,
          explanation: "同一个整体里，点亮 4 份就是 4/8。",
        },
      ],
    },
  ];
</script>
```

- [ ] **Step 4: Re-open the preview and confirm the lesson now renders a three-step chain**

Expected: the static preview shows a lesson-specific board prompt and a quiz summary with three progressive questions.

- [ ] **Step 5: Commit**

```bash
git add preview.html docs/superpowers/plans/2026-05-11-lesson-chain-preview.md
git commit -m "feat: align preview board and quiz with lesson chains"
```

### Task 2: Render the board from the lesson chain instead of a single repeated prompt

**Files:**
- Modify: `preview.html`

- [ ] **Step 1: Write the failing test**

```html
<script>
  const board = {
    stepIndex: 1,
    prompt: "3/8 里的 3 份应该先怎么点亮？",
    selectedCells: [0, 1, 2],
  };
  console.assert(board.prompt.includes("3/8"), "board prompt should be lesson-specific");
</script>
```

- [ ] **Step 2: Run the check to verify the current board is still generic**

Expected: the current preview board still uses the same static fraction-bar wording instead of a lesson-specific interaction prompt.

- [ ] **Step 3: Write the minimal implementation**

```html
<script>
  function renderBoardQuestion(chain, index) {
    return chain[Math.min(index, chain.length - 1)];
  }
</script>
```

- [ ] **Step 4: Re-open the preview and confirm the board content changes with the selected step**

Expected: the board header, prompt, and helper text all come from the active knowledge-point step.

- [ ] **Step 5: Commit**

```bash
git add preview.html
git commit -m "feat: make preview board follow lesson-specific prompts"
```

