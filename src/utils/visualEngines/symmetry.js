/**
 * Symmetry visual engine
 * Supports:
 *   - axial-symmetry   (轴对称图形)
 *
 * params: {
 *   shapeType: "rectangle" | "triangle" | "isosceles" | "arrow" | "letter-A",
 *   axisOrientation: "vertical" | "horizontal" | "diagonal",
 *   showAxis: true,
 *   showReflection: true,
 *   showFoldGuide: false,   // 虚线折叠引导
 *   axisCount?: number,     // 对称轴数量（用于展示多条轴）
 * }
 * steps: [{ key: "shape" | "axis" | "reflection" | "fold" }]
 */

function visible(step, token) {
  if (!step?.reveal?.length) return true;
  return step.reveal.includes(token);
}

// 各种形状的顶点定义（以中心 0,0 为基准）
const SHAPE_DEFS = {
  rectangle: {
    points: [[-60, -40], [60, -40], [60, 40], [-60, 40]],
    axes: [
      { type: "vertical",   x1: 0, y1: -70, x2: 0,  y2: 70, label: "对称轴1" },
      { type: "horizontal", x1: -80, y1: 0, x2: 80, y2: 0,  label: "对称轴2" },
    ],
  },
  isosceles: {
    // 等腰三角形
    points: [[0, -70], [55, 40], [-55, 40]],
    axes: [
      { type: "vertical", x1: 0, y1: -90, x2: 0, y2: 60, label: "对称轴" },
    ],
  },
  square: {
    points: [[-50, -50], [50, -50], [50, 50], [-50, 50]],
    axes: [
      { type: "vertical",   x1: 0,   y1: -75, x2: 0,   y2: 75, label: "轴1" },
      { type: "horizontal", x1: -75, y1: 0,   x2: 75,  y2: 0,  label: "轴2" },
      { type: "diag1",      x1: -60, y1: -60, x2: 60,  y2: 60, label: "轴3" },
      { type: "diag2",      x1: 60,  y1: -60, x2: -60, y2: 60, label: "轴4" },
    ],
  },
  "letter-A": {
    // 大写字母 A
    points: [[0,-70],[20,0],[10,0],[14,20],[-14,20],[-10,0],[-20,0]],
    axes: [
      { type: "vertical", x1: 0, y1: -85, x2: 0, y2: 35, label: "对称轴" },
    ],
  },
  arrow: {
    points: [[0,-60],[30,-20],[15,-20],[15,40],[-15,40],[-15,-20],[-30,-20]],
    axes: [
      { type: "vertical", x1: 0, y1: -75, x2: 0, y2: 55, label: "对称轴" },
    ],
  },
};

function reflectPoints(pts, axis) {
  return pts.map(([x, y]) => {
    if (axis.type === "vertical")   return [-x, y];
    if (axis.type === "horizontal") return [x, -y];
    if (axis.type === "diag1")      return [y, x];
    if (axis.type === "diag2")      return [-y, -x];
    return [x, y];
  });
}

export function renderSymmetryVisual(visual, options = {}) {
  const {
    shapeType = "isosceles",
    showAxis = true,
    showReflection = true,
    showFoldGuide = false,
    axisCount,
  } = visual.params || {};

  const step = visual.steps?.find((item) => item.key === options.stepKey) || null;

  const def = SHAPE_DEFS[shapeType] || SHAPE_DEFS.isosceles;
  const origPts = def.points;
  const axes = axisCount ? def.axes.slice(0, axisCount) : def.axes.slice(0, 1);

  const CX = 180, CY = 130;

  function toSVG([x, y]) { return `${CX + x},${CY + y}`; }
  function toSVGx(x) { return CX + x; }
  function toSVGy(y) { return CY + y; }

  const origPolyStr = origPts.map(toSVG).join(" ");

  // 原始图形
  const shapeEl = visible(step, "shape") ? `
    <polygon points="${origPolyStr}"
      fill="rgba(99,172,229,0.35)" stroke="#3a7ab0" stroke-width="2" stroke-linejoin="round"/>
  ` : "";

  // 对称轴
  const axisEls = (visible(step, "axis") || visible(step, "full")) && showAxis ? axes.map((ax, i) => `
    <line x1="${toSVGx(ax.x1)}" y1="${toSVGy(ax.y1)}"
          x2="${toSVGx(ax.x2)}" y2="${toSVGy(ax.y2)}"
      stroke="#e25" stroke-width="1.8" stroke-dasharray="8,4"/>
    <text x="${toSVGx(ax.x2) + 6}" y="${toSVGy(ax.y2) + 4}"
      fill="#e25" font-size="11">${axes.length > 1 ? ax.label : "对称轴"}</text>
  `).join("") : "";

  // 反射图形
  const reflectionEls = (visible(step, "reflection") || visible(step, "full")) && showReflection
    ? axes.map((ax) => {
        const refPts = reflectPoints(origPts, ax).map(toSVG).join(" ");
        return `<polygon points="${refPts}"
          fill="rgba(229,130,99,0.3)" stroke="#c04820" stroke-width="2"
          stroke-linejoin="round" stroke-dasharray="6,3"/>`;
      }).join("")
    : "";

  // 折叠引导线（连接对应顶点）
  const foldGuideEls = visible(step, "fold") && showFoldGuide
    ? axes.slice(0, 1).map((ax) => {
        const refPts = reflectPoints(origPts, ax);
        return origPts.map(([x, y], i) => {
          const [rx, ry] = refPts[i];
          return `<line x1="${toSVGx(x)}" y1="${toSVGy(y)}"
            x2="${toSVGx(rx)}" y2="${toSVGy(ry)}"
            stroke="#aaa" stroke-width="0.8" stroke-dasharray="3,3"/>`;
        }).join("");
      }).join("")
    : "";

  // 对称轴数量标注
  const countLabel = axes.length > 1 && visible(step, "axis") ? `
    <text x="20" y="252" fill="var(--color-text-secondary,#757575)" font-size="11">
      共 ${axes.length} 条对称轴
    </text>
  ` : "";

  return `
    <svg viewBox="0 0 360 260" aria-label="${shapeType} 轴对称图形">
      ${foldGuideEls}
      ${reflectionEls}
      ${shapeEl}
      ${axisEls}
      ${countLabel}
    </svg>
  `;
}
