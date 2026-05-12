# Curriculum Hierarchy and Difficulty Bank Design

> **Goal:** Restructure the math classroom content model around textbook hierarchy, using the Renjiao grade 5 lower-volume fraction unit as the first standard sample. Each second-level knowledge point becomes one classroom package with knowledge-point-centered interaction and a 1-5 star question bank.

**Architecture:** Keep textbook structure and classroom execution separate. The curriculum tree describes what the textbook contains. The lesson package builder turns one knowledge point into a linear classroom package. The runtime still loads one lesson package at a time and advances through the existing classroom flow.

**Tech Stack:** Vanilla JavaScript, HTML, CSS, local JSON-like module data, existing classroom state utilities.

---

## 1. Problem Statement

The current course data is too coarse. A lesson such as `分数的意义` is being used as if it covers the whole fraction topic, but Renjiao grade 5 lower-volume material requires several second-level knowledge points:

- 分数的意义
- 分数与除法
- 真分数和假分数
- 分数的基本性质
- 约分
- 通分
- 分数和小数的互化

The current interaction board and quiz are also too close to a single example question. A classroom should be organized around a knowledge-point ability target, not around one fixed problem with visual variations.

## 2. Core Decisions

The product will use two layers of representation:

1. **Curriculum Tree**
   - Represents textbook structure: curriculum, unit, knowledge point.
   - Stores metadata such as grade, book, unit title, sequence, and learning objective.
   - Does not store runtime UI state.

2. **Lesson Package**
   - Represents one teachable classroom session for one second-level knowledge point.
   - Contains narration, slides, interaction config, difficulty-based question bank, correction hints, summary, and next preview.
   - Is generated from one knowledge point.

The runtime flow stays linear:

```text
introduction -> explanation -> slides -> interaction -> quiz -> correction -> summary
```

The major content change is that quiz and board content must both come from the same knowledge-point target.

## 3. Standard Sample Unit

The first sample unit will be:

```text
人教版 数学 五年级 下册
  分数的意义和性质
    1. 分数的意义
    2. 分数与除法
    3. 真分数和假分数
    4. 分数的基本性质
    5. 约分
    6. 通分
    7. 分数和小数的互化
```

Each listed item is one classroom package. Do not merge these into one large `分数` lesson.

## 4. Data Model

### 4.1 Curriculum Tree

```js
{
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
        {
          id: "fraction-meaning",
          title: "分数的意义",
          sequence: 1,
          objective: "理解分数表示把单位“1”平均分后的一部分或几部分。",
          lessonPackageId: "fraction-meaning"
        }
      ]
    }
  ]
}
```

### 4.2 Lesson Package

```js
{
  id: "fraction-meaning",
  curriculumId: "renjiao-grade5-volume2",
  unitId: "fraction-meaning-and-properties",
  knowledgePointId: "fraction-meaning",
  title: "分数的意义",
  focus: "理解单位“1”、平均分、分子和分母的含义。",
  teacherGoal: "帮助学生从整体和部分的关系理解分数。",
  objective: "能用分数表示平均分后的部分，并说出分子分母的含义。",
  narration: [...],
  slides: [...],
  interaction: {
    templateKey: "fraction-bar",
    conceptAction: "把单位“1”平均分，再选择其中几份。",
    prompt: "先确认整体，再点亮其中的几份。",
    hint: "分母看总份数，分子看取了几份。"
  },
  questionBank: {
    1: [/* two 1-star questions */],
    2: [/* two 2-star questions */],
    3: [/* two 3-star questions */],
    4: [/* two 4-star questions */],
    5: [/* two 5-star questions */]
  },
  correction: {
    misconceptionMap: [...]
  },
  summary: "...",
  masteryHint: "...",
  nextPreview: "下一课学习分数与除法。"
}
```

## 5. Knowledge-Point-Centered Interaction

The interaction board is a concept operation surface, not a visualization of one quiz question.

Examples:

- `分数的意义`: show unit `1`, equal partition, and selected parts.
- `分数与除法`: connect `a ÷ b` to `a/b`, emphasizing dividend as numerator and divisor as denominator.
- `真分数和假分数`: compare fractions with `1` on a fraction bar or number line.
- `分数的基本性质`: scale numerator and denominator by the same factor and observe unchanged value.
- `约分`: find common factors and simplify to an equivalent fraction.
- `通分`: transform two fractions into equivalent fractions with a common denominator.
- `分数和小数的互化`: move between fraction, division, and decimal forms.

The board may reuse numbers that also appear in practice questions, but its job is to show the concept action. It must not simply ask the same question as the quiz.

## 6. Difficulty-Based Question Bank

Each lesson package must include a `questionBank` with 1-5 star difficulty levels. Each level contains exactly two questions.

Difficulty is based on cognitive load, not only calculation size.

### 6.1 Difficulty Scale

| Stars | Name | Rule |
| --- | --- | --- |
| 1 | 概念识别 | Recognize a definition, term, symbol, or basic meaning. |
| 2 | 直接套用 | Change the numbers, but use the same method directly. |
| 3 | 轻度变式 | Change the expression or context; the student must map the same idea into another form. |
| 4 | 多步判断 | Require conversion plus judgment, comparison, or explanation. |
| 5 | 综合易错 | Include a typical misconception or require switching across multiple representations. |

### 6.2 Question Shape

```js
{
  id: "fraction-meaning-3-1",
  difficulty: 3,
  difficultyLabel: "轻度变式",
  skillTarget: "用分数表示平均分后的部分",
  misconception: "混淆分子和分母",
  prompt: "把一条线段平均分成 7 份，取其中 4 份，可以怎样表示？",
  options: ["4/7", "7/4", "3/7", "4/3"],
  answerIndex: 0,
  explanation: "分母 7 表示平均分成 7 份，分子 4 表示取其中 4 份。",
  retryHint: "先找总份数，再找取了几份。"
}
```

### 6.3 Classroom Selection Strategy

The first implementation does not need full adaptive learning. It should use a simple deterministic strategy:

- Default classroom quiz uses one question each from 1-star, 2-star, and 3-star levels.
- If the student answers correctly, the lesson can show mastery and optionally expose 4-star or 5-star challenge questions later.
- If the student answers incorrectly, correction uses another question from the same star level or drops one level when available.
- The question bank remains complete even if the first UI only renders a three-question classroom quiz.

This gives the product a stable content standard while keeping the first runtime change small.

## 7. Granularity Rules

- A unit corresponds to a textbook section group.
- A knowledge point is the smallest classroom package for this phase.
- One knowledge point must have one clear objective and one main concept action.
- If a knowledge point needs unrelated objectives, split it before writing content.
- Do not use one example problem as the lesson identity.

## 8. Lesson Package Builder

The builder is responsible for converting the curriculum data into runtime lesson packages.

It should:

- flatten the textbook tree into an ordered lesson list for the current classroom
- attach curriculum metadata to each lesson package
- validate that each package has one interaction config
- validate that each package has 5 difficulty levels with 2 questions per level
- derive the default three-question classroom quiz from the question bank
- preserve compatibility for the current linear classroom runtime

## 9. Runtime Contract

The current classroom runtime should remain simple:

1. Load the current lesson package.
2. Render narration, slides, and interaction.
3. Render selected quiz questions from the question bank.
4. Use correction hints from the selected question and package-level misconception map.
5. Move to the next lesson package in textbook order.

The runtime should not know about the full textbook tree except for progress labels and next lesson navigation.

## 10. Files to Change

- `src/data/mathCourse.js`
  - Replace the flat demo lesson list with curriculum data, lesson package data, and builder helpers.

- `src/utils/classroom.js`
  - Keep the flow state, but consume lesson packages built from the new data shape.

- `src/utils/quiz.js`
  - Add helpers for selecting questions from `questionBank`.

- `src/utils/interactionBoard.js`
  - Keep template resolution stable while reading concept-centered interaction metadata.

- `src/main.js`
  - Render quiz chains selected from the question bank while keeping the student flow linear.

- `tests/classroom.test.mjs`
  - Cover curriculum-to-lesson-package mapping and linear order.

- `tests/quiz.test.mjs`
  - Cover difficulty bank validation and default quiz selection.

- `tests/interactionBoard.test.mjs`
  - Cover knowledge-point-centered interaction config resolution.

## 11. Acceptance Criteria

The redesign is complete when:

- the project can represent the Renjiao grade 5 lower-volume fraction unit as one textbook unit
- the unit contains the seven required second-level knowledge points
- each knowledge point produces one classroom package
- every package has one concept-centered interaction config
- every package has a 1-5 star question bank with two questions per level
- the runtime can still move through a single linear classroom flow
- default classroom quiz questions are selected from the difficulty bank
- tests cover the mapping, question bank, and interaction rules

## 12. Risks and Constraints

- Risk: difficulty labels become subjective.
  - Constraint: use the cognitive-load scale in this spec and store `skillTarget` plus `misconception` on each question.

- Risk: content volume grows quickly.
  - Constraint: the standard sample contains only one unit first, with exactly seven classroom packages and ten questions per package.

- Risk: runtime becomes coupled to textbook hierarchy.
  - Constraint: hide tree traversal inside builder helpers and keep runtime package-based.

- Risk: interaction board and questions drift apart.
  - Constraint: both must reference the same knowledge-point objective and concept action.

