import assert from "node:assert/strict";
import test from "node:test";

import { lessonPackages } from "../src/data/mathCourse.js";
import { validateQuestionBank } from "../src/utils/quiz.js";

/**
 * Phase 4 TDD RED test - validates questionBank has real content, not placeholders.
 *
 * Currently FAILS because all questionBanks contain "问题1", "选项1" style placeholders.
 * After filling real questions, this test should PASS.
 */

const PLACEHOLDER_PATTERNS = [
  /^问题\d+$/,
  /^选项\d+$/,
  /^答案\d+$/,
];

const EMPTY_FIELDS = ["prompt", "explanation", "retryHint"];

function isPlaceholder(text) {
  return PLACEHOLDER_PATTERNS.some((p) => p.test(text));
}

function hasRealContent(value) {
  return typeof value === "string" && value.trim().length > 0 && !isPlaceholder(value);
}

test("all lessonPackages have questionBank with real prompts", () => {
  const failures = [];

  for (const pkg of lessonPackages) {
    const bank = pkg.questionBank;
    if (!bank || typeof bank !== "object") {
      failures.push(`${pkg.id}: missing questionBank`);
      continue;
    }

    for (const [difficulty, questions] of Object.entries(bank)) {
      if (!Array.isArray(questions)) {
        failures.push(`${pkg.id}: difficulty ${difficulty} is not an array`);
        continue;
      }

      questions.forEach((q, idx) => {
        if (!q || typeof q !== "object") {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} is invalid`);
          return;
        }

        if (!hasRealContent(q.prompt)) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has placeholder prompt "${q.prompt}"`);
        }
      });
    }
  }

  assert.deepEqual(failures, [], `Found ${failures.length} placeholder prompts:\n${failures.join("\n")}`);
});

test("all lessonPackages have questionBank with real options (4 distinct choices)", () => {
  const failures = [];

  for (const pkg of lessonPackages) {
    const bank = pkg.questionBank;
    if (!bank || typeof bank !== "object") continue;

    for (const [difficulty, questions] of Object.entries(bank)) {
      questions.forEach((q, idx) => {
        const opts = q.options;
        if (!Array.isArray(opts) || opts.length < 4) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has ${opts?.length ?? 0} options (need 4)`);
          return;
        }

        const placeholders = opts.filter((o) => isPlaceholder(o));
        if (placeholders.length > 0) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has placeholder options: ${placeholders.join(", ")}`);
        }

        const distinct = new Set(opts);
        if (distinct.size !== opts.length) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has duplicate options`);
        }
      });
    }
  }

  assert.deepEqual(failures, [], `Found ${failures.length} option issues:\n${failures.join("\n")}`);
});

test("all lessonPackages have questionBank with real explanation and retryHint", () => {
  const failures = [];

  for (const pkg of lessonPackages) {
    const bank = pkg.questionBank;
    if (!bank || typeof bank !== "object") continue;

    for (const [difficulty, questions] of Object.entries(bank)) {
      questions.forEach((q, idx) => {
        if (!hasRealContent(q.explanation)) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has empty explanation`);
        }
        if (!hasRealContent(q.retryHint)) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has empty retryHint`);
        }
      });
    }
  }

  assert.deepEqual(failures, [], `Found ${failures.length} empty feedback fields:\n${failures.join("\n")}`);
});

test("all lessonPackages have questionBank with skillTarget and misconception", () => {
  const failures = [];

  for (const pkg of lessonPackages) {
    const bank = pkg.questionBank;
    if (!bank || typeof bank !== "object") continue;

    for (const [difficulty, questions] of Object.entries(bank)) {
      questions.forEach((q, idx) => {
        if (!hasRealContent(q.skillTarget)) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has empty skillTarget`);
        }
        if (!hasRealContent(q.misconception)) {
          failures.push(`${pkg.id}: difficulty ${difficulty} question ${idx + 1} has empty misconception`);
        }
      });
    }
  }

  assert.deepEqual(failures, [], `Found ${failures.length} empty metadata fields:\n${failures.join("\n")}`);
});

test("questionBank structure passes validateQuestionBank for all packages", () => {
  const failures = [];

  for (const pkg of lessonPackages) {
    const errors = validateQuestionBank(pkg.questionBank);
    if (errors.length > 0) {
      failures.push(`${pkg.id}: ${errors.join("; ")}`);
    }
  }

  assert.deepEqual(failures, [], `Found ${failures.length} validation errors:\n${failures.join("\n")}`);
});