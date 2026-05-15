/**
 * Geometry visual engine
 * Renders SVG diagrams for geometry concepts (parallelogram area, etc.)
 */

function visible(step, token) {
  if (!step?.reveal?.length) return true;
  return step.reveal.includes(token);
}

export function renderGeometryVisual(visual, options = {}) {
  if (visual.sceneType !== "parallelogram-area-cut") {
    return "";
  }

  const { base = 6, height = 4, skew = 2 } = visual.params;
  const step = visual.steps?.find((item) => item.key === options.stepKey) || null;

  return `
    <svg viewBox="0 0 360 240" aria-label="平行四边形面积图">
      <text x="24" y="24" class="scene-title">平行四边形</text>
      ${visible(step, "shape") ? `<polygon points="80,180 250,180 210,80 40,80" class="shape shape--parallelogram" />` : ""}
      ${visible(step, "cut-line") ? `<line x1="80" y1="180" x2="80" y2="80" class="cut-line" />` : ""}
      ${visible(step, "rectangle-result") ? `<rect x="80" y="80" width="170" height="100" class="rectangle-result" />` : ""}
      <text x="150" y="205" class="base-label">底 ${base}</text>
      <text x="56" y="132" class="height-label">高 ${height}</text>
      <text x="268" y="96" class="skew-label">偏移 ${skew}</text>
    </svg>
  `;
}