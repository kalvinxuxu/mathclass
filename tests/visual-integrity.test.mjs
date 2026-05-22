import test from "node:test";
import assert from "node:assert/strict";

import { lessons } from "../src/data/mathCourse.js";

// RENDERERS domains — extracted from src/utils/visuals.js RENDERERS constant
const RENDERER_DOMAINS = [
  "geometry",
  "equation",
  "set",
  "direction",
  "symmetry",
  "coordinate",
  "process",
];

// ---------------------------------------------------------------------------
// Required-visual-lesson registry
// Extracted from docs/superpowers/plans/2026-05-22-grade5-visual-audit-LESSON-BY-LESSON.md
// MUST HAVE visual: core concept lessons that are currently missing both visual AND slideVisuals
// ---------------------------------------------------------------------------
const MUST_HAVE_VISUAL = new Set([
  "fraction-meaning",
  "fraction-division",
  "proper-improper-fraction",
  "fraction-basic-property",
  "common-denominator",
  "decimal-times-decimal",
  "viewing-front-side",
  "viewing-three-view",
  "factor-multiple-concept",
  "cuboid-cube-surface-area",
  "cuboid-cube-volume",
  "rotation", // also needs slideVisuals, but primarily needs visual
]);

const MUST_HAVE_SLIDE_VISUALS = new Set([
  "algebraic-expression",
  "different-denominator-add",
  "rotation",
]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function grade5Lessons() {
  return lessons.filter(
    (l) =>
      l.curriculumId === "renjiao-grade5-volume1" ||
      l.curriculumId === "renjiao-grade5-volume2"
  );
}

function hasValidVisual(lesson) {
  const v = lesson.visual;
  if (!v) return false;
  const domain = v.domain || v.type;
  if (!domain || typeof domain !== "string") return false;
  const params = v.params || (v.data && typeof v.data === "object" ? v.data : null);
  if (!params || typeof params !== "object" || Object.keys(params).length === 0) return false;
  return true;
}

function hasValidSlideVisuals(lesson) {
  return (
    Array.isArray(lesson.slideVisuals) &&
    lesson.slideVisuals.length > 0 &&
    lesson.slideVisuals.every(
      (sv) =>
        (sv.domain || sv.type) &&
        ((sv.params || (sv.data && typeof sv.data === "object" ? sv.data : null)))
    )
  );
}

// ---------------------------------------------------------------------------
// Test 1 (updated): required-visual-lesson-integrity
// Fails if a MUST HAVE visual/slideVisuals lesson is currently missing that metadata.
// ---------------------------------------------------------------------------

test("required-visual-lesson-integrity: MUST HAVE visual lessons must have valid visual metadata", () => {
  const failures = [];

  for (const lesson of grade5Lessons()) {
    const id = lesson.id;
    const mustHaveVisual = MUST_HAVE_VISUAL.has(id);
    const mustHaveSlideVisuals = MUST_HAVE_SLIDE_VISUALS.has(id);

    if (!mustHaveVisual && !mustHaveSlideVisuals) continue;

    if (mustHaveVisual && !hasValidVisual(lesson)) {
      failures.push(`${id}: MUST HAVE visual but has no valid visual metadata`);
    }
    if (mustHaveSlideVisuals && !hasValidSlideVisuals(lesson)) {
      failures.push(`${id}: MUST HAVE slideVisuals but has no valid slideVisuals`);
    }
  }

  if (failures.length > 0) {
    assert.fail(
      `Required visual integrity failures:\n  - ${failures.join("\n  - ")}`
    );
  }
});

// ---------------------------------------------------------------------------
// Test 1b: structural validation for existing visual metadata
// Ensures any lesson that ALREADY has visual/slideVisuals metadata keeps it valid
// ---------------------------------------------------------------------------

test("required-visual-lesson-integrity: existing visual metadata must remain structurally valid", () => {
  const g5 = grade5Lessons();
  const failures = [];

  for (const lesson of g5) {
    const v = lesson.visual;
    if (!v) continue;

    const domain = v.domain || v.type;
    if (!domain || typeof domain !== "string" || domain.trim() === "") {
      failures.push(`${lesson.id}: visual has no valid domain/type`);
    }

    const params = v.params || (v.data && typeof v.data === "object" ? v.data : null);
    if (!params || typeof params !== "object" || Object.keys(params).length === 0) {
      failures.push(`${lesson.id}: visual has no params/data`);
    }

    if (Array.isArray(lesson.slideVisuals) && lesson.slideVisuals.length === 0) {
      failures.push(`${lesson.id}: slideVisuals is present but empty`);
    }
  }

  for (const lesson of g5) {
    if (!Array.isArray(lesson.slideVisuals) || lesson.slideVisuals.length === 0) continue;
    for (let i = 0; i < lesson.slideVisuals.length; i++) {
      const sv = lesson.slideVisuals[i];
      if (!sv.domain && !sv.type) {
        failures.push(`${lesson.id}[${i}]: slideVisual has neither domain nor type`);
      }
      const svParams = sv.params || (sv.data && typeof sv.data === "object" ? sv.data : null);
      if (!svParams || typeof svParams !== "object") {
        failures.push(`${lesson.id}[${i}]: slideVisual has no params/data`);
      }
    }
  }

  if (failures.length > 0) {
    assert.fail(`Visual structural failures:\n  - ${failures.join("\n  - ")}`);
  }
});

// ---------------------------------------------------------------------------
// Test 2: grade-5-domain-dispatcher-coverage
// ---------------------------------------------------------------------------

test("grade-5-domain-dispatcher-coverage: visual domains must be in RENDERERS", () => {
  const failures = [];

  for (const lesson of grade5Lessons()) {
    if (lesson.visual?.domain && !RENDERER_DOMAINS.includes(lesson.visual.domain)) {
      failures.push(
        `${lesson.id}: visual.domain "${lesson.visual.domain}" not in RENDERERS`
      );
    }

    if (Array.isArray(lesson.slideVisuals)) {
      for (let i = 0; i < lesson.slideVisuals.length; i++) {
        const sv = lesson.slideVisuals[i];
        if (sv.domain && !RENDERER_DOMAINS.includes(sv.domain)) {
          failures.push(
            `${lesson.id}[${i}]: slideVisual domain "${sv.domain}" not in RENDERERS`
          );
        }
      }
    }
  }

  if (failures.length > 0) {
    assert.fail(`Domain dispatcher gaps:\n  - ${failures.join("\n  - ")}`);
  }
});

// ---------------------------------------------------------------------------
// Test 3: grade-5-sceneType-renderer-support
// ---------------------------------------------------------------------------

const SUPPORTED_SCENE_TYPES = {
  geometry: new Set([
    "rectangle", "square", "parallelogram", "triangle", "trapezoid",
    "cube", "cuboid", "cuboid-three-view",
    "line-symmetric", "point-symmetric", "axial-symmetric",
    "polygon",
    "parallelogram-area-cut", "triangle-area-cut", "trapezoid-area-cut",
  ]),
  equation: new Set(["balance-basic", "balance-variable", "equation-solve"]),
  set: new Set([
    "venn-two", "venn-three", "set-operation",
    "venn-two-groups",
  ]),
  direction: new Set(["compass", "direction-map", "direction-basic"]),
  symmetry: new Set([
    "line-symmetric", "point-symmetric", "axial-symmetry", "axial-symmetric",
  ]),
  coordinate: new Set(["coordinate-grid", "coordinate-grid-basic"]),
  process: new Set(["process-basic"]),
  lineChart: new Set(["line-chart"]),
};

test("grade-5-sceneType-renderer-support: sceneType must be valid for its domain", () => {
  const failures = [];

  for (const lesson of grade5Lessons()) {
    const pairs = [];

    if (lesson.visual?.domain && lesson.visual?.sceneType) {
      pairs.push({
        domain: lesson.visual.domain,
        sceneType: lesson.visual.sceneType,
        source: "visual",
      });
    }

    if (Array.isArray(lesson.slideVisuals)) {
      for (let i = 0; i < lesson.slideVisuals.length; i++) {
        const sv = lesson.slideVisuals[i];
        if (sv.domain && sv.sceneType) {
          pairs.push({
            domain: sv.domain,
            sceneType: sv.sceneType,
            source: `slideVisuals[${i}]`,
          });
        }
      }
    }

    for (const { domain, sceneType, source } of pairs) {
      const allowed = SUPPORTED_SCENE_TYPES[domain];
      if (!allowed) continue; // domain valid but unconstrained
      if (!allowed.has(sceneType)) {
        failures.push(
          `${lesson.id} (${source}): sceneType "${sceneType}" not supported for domain "${domain}"`
        );
      }
    }
  }

  if (failures.length > 0) {
    assert.fail(`SceneType failures:\n  - ${failures.join("\n  - ")}`);
  }
});

// ---------------------------------------------------------------------------
// Test 4: question prompt vs visualSpec params mismatch
// ---------------------------------------------------------------------------

import { lessonPackages as mathLessonPackages } from "../src/data/mathCourse.js";

function flattenQuestionsQB(questionBank) {
  const out = [];
  for (const level of [1, 2, 3, 4, 5]) {
    for (const q of questionBank?.[level] || []) out.push({ ...q, level });
  }
  return out;
}

test("triangle area questions do not reuse mismatched base/height values", () => {
  const lesson = mathLessonPackages.find((l) => l.id === "triangle-area");
  if (!lesson) {
    assert.fail("triangle-area lesson not found");
    return;
  }

  const failures = [];

  for (const question of flattenQuestionsQB(lesson.questionBank)) {
    if (question.visualSpec?.sceneType !== "triangle-area") continue;
    const { base, height } = question.visualSpec.params;
    const prompt = question.prompt || question.stem || "";
    if (!prompt.includes(String(base)) || !prompt.includes(String(height))) {
      failures.push(`${question.id}: prompt does not contain visualSpec params ${base}/${height}`);
    }
  }

  assert.deepEqual(failures, []);
});