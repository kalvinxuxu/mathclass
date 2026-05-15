import test from "node:test";
import assert from "node:assert/strict";

import { renderVisual, normalizeVisualConfig } from "../src/utils/visuals.js";

test("normalizeVisualConfig upgrades legacy type/data visuals into domain config", () => {
  const visual = normalizeVisualConfig({
    type: "direction",
    data: {
      directions: [{ angle: 45, label: "NE", distance: 3 }]
    }
  });

  assert.equal(visual.domain, "direction");
  assert.equal(visual.sceneType, "direction-basic");
  assert.deepEqual(visual.params.directions, [{ angle: 45, label: "NE", distance: 3 }]);
});

test("renderVisual dispatches new domain-based visuals", () => {
  const markup = renderVisual({
    domain: "geometry",
    sceneType: "parallelogram-area-cut",
    params: { base: 6, height: 4, skew: 2 },
    annotations: { showBase: true, showHeight: true }
  });

  assert.match(markup, /svg/i);
  assert.match(markup, /data-visual-domain="geometry"/i);
  assert.match(markup, /底/i);
  assert.match(markup, /高/i);
});

test("geometry engine renders parallelogram with base and height labels", () => {
  const markup = renderVisual({
    domain: "geometry",
    sceneType: "parallelogram-area-cut",
    params: { base: 6, height: 4, skew: 2 },
    annotations: { showBase: true, showHeight: true }
  });

  assert.match(markup, /平行四边形/i);
  assert.match(markup, /base-label/i);
  assert.match(markup, /height-label/i);
});

test("equation engine renders balance scene with unknown and equal groups", () => {
  const markup = renderVisual({
    domain: "equation",
    sceneType: "balance-basic",
    params: {
      left: [{ kind: "unknown", label: "x" }, { kind: "value", label: "3" }],
      right: [{ kind: "value", label: "8" }]
    }
  });

  assert.match(markup, /data-visual-domain="equation"/i);
  assert.match(markup, /unknown-block/i);
  assert.match(markup, /equals-bar/i);
});

test("set engine renders overlap region and labels", () => {
  const markup = renderVisual({
    domain: "set",
    sceneType: "venn-two-groups",
    params: {
      sets: [
        { label: "数学", x: 120, y: 150, r: 80 },
        { label: "语文", x: 200, y: 150, r: 80 }
      ]
    }
  });

  assert.match(markup, /数学/i);
  assert.match(markup, /语文/i);
  assert.match(markup, /circle/i);
});

test("direction engine renders compass labels and route arrows", () => {
  const markup = renderVisual({
    domain: "direction",
    sceneType: "direction-route",
    params: {
      route: [
        { heading: "NE", angle: 45, distance: 3, label: "第一段" },
        { heading: "SW", angle: 225, distance: 2, label: "第二段" }
      ]
    }
  });

  assert.match(markup, /N/i);
  assert.match(markup, /第一段/i);
  assert.match(markup, /第二段/i);
});

test("geometry engine can reveal cut line and rectangle result by step", () => {
  const markup = renderVisual(
    {
      domain: "geometry",
      sceneType: "parallelogram-area-cut",
      params: { base: 6, height: 4, skew: 2 },
      steps: [
        { key: "original", reveal: ["shape"] },
        { key: "cut", reveal: ["shape", "cut-line"] },
        { key: "result", reveal: ["rectangle-result"] }
      ]
    },
    { stepKey: "result" },
  );

  assert.match(markup, /rectangle-result/i);
});
