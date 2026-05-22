import test from "node:test";
import assert from "node:assert/strict";
import { renderVisual } from "../src/utils/visuals.js";

const cases = [
  { domain: "geometry", sceneType: "triangle-area-cut", params: { base: 6, height: 4 } },
  { domain: "geometry", sceneType: "trapezoid-area-cut", params: { topBase: 3, bottomBase: 5, height: 4 } },
  { domain: "geometry", sceneType: "cuboid-net", params: { cuboid: { length: 4, width: 3, height: 2 }, highlightFace: "front" } },
  { domain: "geometry", sceneType: "rotation-diagram", params: { shape: "triangle", center: { x: 200, y: 160 }, angle: 90, direction: "clockwise" } },
  { domain: "geometry", sceneType: "cube-surface-area", params: { edge: 3 } },
  { domain: "lineChart", sceneType: "line-chart", params: { title: "某地一周气温变化", points: [{ x: "周一", y: 12 }, { x: "周二", y: 14 }, { x: "周三", y: 10 }] } },
];

for (const visual of cases) {
  test(`renderVisual supports ${visual.domain}/${visual.sceneType}`, () => {
    const html = renderVisual(visual);
    assert.equal(typeof html, "string");
    assert.notEqual(html.trim(), "");
  });
}