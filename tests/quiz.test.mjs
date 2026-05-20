import assert from "node:assert/strict";
import test from "node:test";

import {
  DIFFICULTY_LEVELS,
  evaluateQuizSelection,
  selectDefaultQuizChain,
  selectGuideQuestions,
  validateQuestionBank,
} from "../src/utils/quiz.js";

function makeQuestion(difficulty, index, overrides = {}) {
  return {
    id: `sample-${difficulty}-${index}`,
    difficulty,
    difficultyLabel: DIFFICULTY_LEVELS[difficulty - 1].label,
    skillTarget: "理解分数知识点",
    misconception: "混淆概念",
    prompt: `第 ${difficulty} 星第 ${index} 题`,
    options: ["正确", "错误", "干扰项"],
    answerIndex: 0,
    explanation: "答对了。",
    retryHint: "再想想这个知识点。",
    ...overrides,
  };
}

function makeQuestionBank(overrides = {}) {
  return {
    1: [makeQuestion(1, 1), makeQuestion(1, 2), makeQuestion(1, 3)],
    2: [makeQuestion(2, 1), makeQuestion(2, 2), makeQuestion(2, 3)],
    3: [makeQuestion(3, 1), makeQuestion(3, 2), makeQuestion(3, 3)],
    4: [makeQuestion(4, 1), makeQuestion(4, 2), makeQuestion(4, 3)],
    5: [makeQuestion(5, 1), makeQuestion(5, 2)],
    ...overrides,
  };
}

test("difficulty levels define the 1-5 star scale", () => {
  assert.deepEqual(
    DIFFICULTY_LEVELS.map((level) => level.stars),
    [1, 2, 3, 4, 5],
  );
  assert.equal(DIFFICULTY_LEVELS[0].label, "概念识别");
  assert.equal(DIFFICULTY_LEVELS[4].label, "综合易错");
});

test("validateQuestionBank accepts five levels with two questions each", () => {
  const errors = validateQuestionBank(makeQuestionBank());

  assert.deepEqual(errors, []);
});

test("validateQuestionBank catches missing levels and wrong counts", () => {
  const missingLevelErrors = validateQuestionBank({
    1: [makeQuestion(1, 1), makeQuestion(1, 2), makeQuestion(1, 3)],
  });
  const wrongCountErrors = validateQuestionBank(
    makeQuestionBank({
      3: [makeQuestion(3, 1), makeQuestion(3, 2)],
    }),
  );

  assert.equal(missingLevelErrors.includes("difficulty 2 must be an array"), true);
  assert.equal(wrongCountErrors.includes("difficulty 3 must contain at least 3 questions for migrated lessons"), true);
});

test("validateQuestionBank rejects extra difficulty levels", () => {
  const errors = validateQuestionBank(
    makeQuestionBank({
      6: [makeQuestion(5, 1), makeQuestion(5, 2)],
    }),
  );

  assert.equal(errors.includes("questionBank must contain exactly difficulty levels 1, 2, 3, 4, 5"), true);
});

test("validateQuestionBank catches invalid question shape", () => {
  const errors = validateQuestionBank(
    makeQuestionBank({
      2: [
        makeQuestion(2, 1, { difficulty: 3 }),
        makeQuestion(2, 2, { options: ["only one"], answerIndex: 4 }),
      ],
    }),
  );

  assert.equal(errors.includes("difficulty 2 question 1 has mismatched difficulty"), true);
  assert.equal(errors.includes("difficulty 2 question 2 must have at least 2 options"), true);
  assert.equal(errors.includes("difficulty 2 question 2 has invalid answerIndex"), true);
});

test("validateQuestionBank reports malformed or incomplete questions", () => {
  const errors = validateQuestionBank(
    makeQuestionBank({
      4: [
        null,
        makeQuestion(4, 2, {
          prompt: undefined,
        }),
      ],
    }),
  );

  assert.equal(errors.includes("difficulty 4 question 1 must be an object"), true);
  assert.equal(errors.includes("difficulty 4 question 2 missing prompt"), true);
});

test("selectDefaultQuizChain picks 3 questions each from difficulties 1-4 (12 total)", () => {
  const chain = selectDefaultQuizChain(makeQuestionBank());

  assert.equal(chain.length, 12);
  assert.deepEqual(chain.slice(0, 3).map((question) => question.difficulty), [1, 1, 1]);
  assert.deepEqual(chain.slice(3, 6).map((question) => question.difficulty), [2, 2, 2]);
  assert.deepEqual(chain.slice(6, 9).map((question) => question.difficulty), [3, 3, 3]);
  assert.deepEqual(chain.slice(9, 12).map((question) => question.difficulty), [4, 4, 4]);
  assert.deepEqual(chain.map((question) => question.step), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test("evaluateQuizSelection marks the correct option", () => {
  const chain = selectDefaultQuizChain(makeQuestionBank());
  const result = evaluateQuizSelection(chain[0], chain[0].answerIndex);

  assert.equal(result.correct, true);
  assert.equal(result.expectedIndex, chain[0].answerIndex);
  assert.equal(result.selectedText, "正确");
  assert.equal(result.expectedText, "正确");
  assert.equal(result.feedback, chain[0].explanation);
});

test("evaluateQuizSelection explains wrong answers", () => {
  const chain = selectDefaultQuizChain(makeQuestionBank());
  const result = evaluateQuizSelection(chain[0], 1);

  assert.equal(result.correct, false);
  assert.equal(result.selectedIndex, 1);
  assert.equal(result.feedback, chain[0].retryHint);
});

test("evaluateQuizSelection handles invalid selections", () => {
  const chain = selectDefaultQuizChain(makeQuestionBank());
  const result = evaluateQuizSelection(chain[0], null);

  assert.equal(result.correct, false);
  assert.equal(result.selectedIndex, null);
  assert.equal(result.selectedText, "");
  assert.equal(result.expectedText, "正确");
  assert.equal(result.feedback, "先选择一个答案，再提交。");
});

test("selectGuideQuestions prefers 5-star then 4-star questions", () => {
  const bank = makeQuestionBank();
  const guide = selectGuideQuestions(bank, 3);

  assert.equal(guide.length, 3);
  assert.equal(guide[0].difficulty, 5);
  assert.equal(guide[1].difficulty, 5);
  assert.equal(guide[2].difficulty, 4);
});

test("selectGuideQuestions excludes specified IDs", () => {
  const bank = makeQuestionBank();
  const guide = selectGuideQuestions(bank, 4, ["sample-5-1", "sample-5-2"]);

  assert.equal(guide.every((q) => q.difficulty === 4), true);
  assert.equal(guide.length, 3);
});

test("selectGuideQuestions returns all available when count exceeds pool", () => {
  const bank = makeQuestionBank();
  const guide = selectGuideQuestions(bank, 10);

  assert.equal(guide.length, 5);
});
