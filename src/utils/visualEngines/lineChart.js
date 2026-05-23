/**
 * Line chart visual engine
 * sceneType: "line-chart"
 * params: {
 *   points: [{ x: number|string, y: number, label?: string }],
 *   xLabel?: string,
 *   yLabel?: string,
 *   title?: string,
 *   yMin?: number,   // 可选，不传则自动计算
 *   yMax?: number,
 *   highlightIndex?: number,  // 高亮某个数据点
 *   trend?: "up"|"down"|"mixed"  // 控制连线颜色提示
 * }
 * steps: [{ key: "points", reveal: ["point-0","point-1",...] }, ...]
 */

function visible(step, token) {
  if (!step?.reveal?.length) return true;
  return step.reveal.includes(token);
}

export function renderLineChartVisual(visual, options = {}) {
  const sceneType = visual.sceneType || visual.type;

  // Support both "line-chart-reading", "line-chart-basic" and "line-chart" scene types
  if (sceneType !== "line-chart" && sceneType !== "line-chart-basic" && sceneType !== "line-chart-reading") return "";
  const {
    points = [],
    xLabel = "",
    yLabel = "",
    title = "",
    highlightIndex = -1,
    trend = "mixed",
  } = visual.params || {};

  // Support both { labels, values } and { points } input formats
  let pts = points;
  if (!pts || pts.length === 0) {
    const labels = visual.params?.labels || [];
    const values = visual.params?.values || [];
    pts = labels.map((label, i) => ({ x: label, y: values[i] ?? 0, label }));
  }

  if (pts.length === 0) return "";

  const step = visual.steps?.find((item) => item.key === options.stepKey) || null;

  // ── 坐标系参数 ──
  const SVG_W = 360, SVG_H = 240;
  const marginLeft = 48, marginRight = 20, marginTop = 28, marginBottom = 44;
  const chartW = SVG_W - marginLeft - marginRight;
  const chartH = SVG_H - marginTop - marginBottom;

  const yValues = pts.map((p) => p.y);
  const rawMin = Math.min(...yValues);
  const rawMax = Math.max(...yValues);
  const yPad = (rawMax - rawMin) * 0.15 || 1;
  const yMin = visual.params.yMin ?? Math.max(0, rawMin - yPad);
  const yMax = visual.params.yMax ?? rawMax + yPad;
  const yRange = yMax - yMin || 1;

  const n = pts.length;
  const xStep = chartW / Math.max(n - 1, 1);

  function px(i) { return marginLeft + i * xStep; }
  function py(v) { return marginTop + chartH * (1 - (v - yMin) / yRange); }

  // ── Y轴刻度 ──
  const yTickCount = 4;
  const yTickStep = yRange / yTickCount;
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) => yMin + i * yTickStep);

  const gridLines = yTicks.map((v) => {
    const y = py(v);
    return `<line x1="${marginLeft}" y1="${y}" x2="${marginLeft + chartW}" y2="${y}"
      stroke="var(--color-border-tertiary,#e0e0e0)" stroke-width="0.8"/>
      <text x="${marginLeft - 6}" y="${y + 4}" text-anchor="end"
        fill="var(--color-text-secondary,#757575)" font-size="10">${Math.round(v)}</text>`;
  }).join("");

  // ── X轴标签 ──
  const xLabels = pts.map((p, i) => {
    const label = p.label ?? p.x ?? i;
    return `<text x="${px(i)}" y="${marginTop + chartH + 16}" text-anchor="middle"
      fill="var(--color-text-secondary,#757575)" font-size="10">${label}</text>`;
  }).join("");

  // ── 连线 ──
  const lineColor = trend === "up" ? "#2a8a5a" : trend === "down" ? "#c04820" : "#3a7ab0";

  const visibleIndices = pts.map((_, i) => i).filter((i) => !step || visible(step, `point-${i}`));

  let polyline = "";
  if (visibleIndices.length >= 2) {
    const linePts = visibleIndices.map((i) => `${px(i)},${py(pts[i].y)}`).join(" ");
    polyline = `<polyline points="${linePts}" fill="none" stroke="${lineColor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  }

  // 面积填充（淡色）
  let areaPath = "";
  if (visibleIndices.length >= 2) {
    const top = visibleIndices.map((i) => `${px(i)},${py(pts[i].y)}`).join(" ");
    const first = visibleIndices[0], last = visibleIndices[visibleIndices.length - 1];
    const bottom = `${px(last)},${marginTop + chartH} ${px(first)},${marginTop + chartH}`;
    areaPath = `<polygon points="${top} ${bottom}" fill="${lineColor}" fill-opacity="0.08"/>`;
  }

  // ── 数据点 ──
  const dots = visibleIndices.map((i) => {
    const p = pts[i];
    const isHighlight = i === highlightIndex;
    const x = px(i), y = py(p.y);
    return `
      <circle cx="${x}" cy="${y}" r="${isHighlight ? 7 : 4}"
        fill="${isHighlight ? "#e25" : lineColor}" stroke="#fff" stroke-width="${isHighlight ? 2 : 1.5}"/>
      ${isHighlight ? `
        <text x="${x}" y="${y - 12}" text-anchor="middle"
          fill="#e25" font-size="11" font-weight="bold">${p.y}</text>
      ` : ""}
    `;
  }).join("");

  // ── 轴 ──
  const axes = `
    <line x1="${marginLeft}" y1="${marginTop}" x2="${marginLeft}" y2="${marginTop + chartH}"
      stroke="var(--color-text-secondary,#aaa)" stroke-width="1.2"/>
    <line x1="${marginLeft}" y1="${marginTop + chartH}" x2="${marginLeft + chartW}" y2="${marginTop + chartH}"
      stroke="var(--color-text-secondary,#aaa)" stroke-width="1.2"/>
    ${yLabel ? `<text x="12" y="${marginTop + chartH/2}" text-anchor="middle"
      fill="var(--color-text-secondary,#757575)" font-size="10"
      transform="rotate(-90,12,${marginTop + chartH/2})">${yLabel}</text>` : ""}
    ${xLabel ? `<text x="${marginLeft + chartW/2}" y="${SVG_H - 4}" text-anchor="middle"
      fill="var(--color-text-secondary,#757575)" font-size="10">${xLabel}</text>` : ""}
  `;

  const titleEl = title
    ? `<text x="${SVG_W/2}" y="18" text-anchor="middle"
        fill="var(--color-text-primary,#212121)" font-size="12" font-weight="500">${title}</text>`
    : "";

  return `
    <svg viewBox="0 0 ${SVG_W} ${SVG_H}" aria-label="${title || "折线统计图"}">
      ${titleEl}
      ${gridLines}
      ${axes}
      ${xLabels}
      ${areaPath}
      ${polyline}
      ${dots}
    </svg>
  `;
}
