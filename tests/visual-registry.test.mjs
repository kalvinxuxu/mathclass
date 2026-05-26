import test from "node:test";
import assert from "node:assert/strict";

// Test will fail until we create src/visuals/registry.js
let renderVisualSpec;
try {
  ({ renderVisualSpec } = await import("../src/visuals/registry.js"));
} catch (e) {
  // Expected failure: module not found
}

test("renderVisualSpec exists as exported function", () => {
  assert.equal(typeof renderVisualSpec, "function");
});

test("renderVisualSpec dispatches coordinate-grid-basic spec", () => {
  const html = renderVisualSpec({
    type: "coordinate-grid-basic",
    schemaVersion: 1,
    payload: { gridSize: 5, points: [{ x: 1, y: 1, label: "A" }] },
    assets: [],
    fallback: { text: "A 在 (1,1)" },
  });

  assert.match(html, /svg/i);
  assert.match(html, /A/);
  assert.match(html, /data-visual-domain="coordinate"/i);
});

test("renderVisualSpec dispatches set-venn spec", () => {
  const html = renderVisualSpec({
    type: "set-venn",
    schemaVersion: 1,
    payload: {
      sets: [
        { label: "A", x: 100, y: 100, r: 80 },
        { label: "B", x: 180, y: 100, r: 80 },
      ],
    },
    assets: [],
    fallback: { text: "集合 A 和 B" },
  });

  assert.match(html, /svg/i);
  assert.match(html, /A/);
  assert.match(html, /B/);
  assert.match(html, /data-visual-domain="set"/i);
});

test("renderVisualSpec falls back to fallback text for unknown types", () => {
  const html = renderVisualSpec({
    type: "unknown-visual-type",
    schemaVersion: 1,
    payload: {},
    assets: [],
    fallback: { text: "无法渲染此视觉" },
  });

  assert.match(html, /无法渲染此视觉/i);
});

test("renderVisualSpec returns empty string for null spec", () => {
  const html = renderVisualSpec(null);
  assert.equal(html, "");
});