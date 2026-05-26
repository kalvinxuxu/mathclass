import test from "node:test";
import assert from "node:assert/strict";

// Test will fail until we create src/visuals/normalize.js
let normalizeVisualSpec;
try {
  ({ normalizeVisualSpec } = await import("../src/visuals/normalize.js"));
} catch (e) {
  // Expected failure: module not found
}

test("normalizeVisualSpec exists as exported function", () => {
  assert.equal(typeof normalizeVisualSpec, "function");
});

test("normalizeVisualSpec converts legacy coordinate visual to versioned spec", () => {
  const spec = normalizeVisualSpec({
    type: "coordinate",
    data: { points: [{ x: 2, y: 3, label: "A" }], gridSize: 5 },
  });

  assert.equal(spec.type, "coordinate-grid-basic");
  assert.equal(spec.schemaVersion, 1);
  assert.deepEqual(spec.payload.points, [{ x: 2, y: 3, label: "A" }]);
  assert.equal(spec.fallback.text.includes("坐标"), true);
});

test("normalizeVisualSpec returns existing versioned specs unchanged", () => {
  const existing = {
    type: "coordinate-grid-basic",
    schemaVersion: 1,
    payload: { gridSize: 5, points: [{ x: 1, y: 1, label: "P" }] },
    assets: [],
    fallback: { text: "点 P 在 (1,1)" },
  };

  const result = normalizeVisualSpec(existing);
  assert.equal(result, existing);
  assert.equal(result.type, "coordinate-grid-basic");
  assert.equal(result.schemaVersion, 1);
});

test("normalizeVisualSpec handles null/undefined input", () => {
  assert.equal(normalizeVisualSpec(null), null);
  assert.equal(normalizeVisualSpec(undefined), null);
});

test("normalizeVisualSpec returns null for unknown types", () => {
  const result = normalizeVisualSpec({ type: "unknown-type", data: {} });
  assert.equal(result, null);
});