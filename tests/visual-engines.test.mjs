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
