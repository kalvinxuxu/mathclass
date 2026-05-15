/**
 * Equation visual renderer
 */

function renderSide(items = [], sideClass) {
  return `
    <div class="${sideClass}">
      ${items.map((item) => `
        <span class="${item.kind === "unknown" ? "unknown-block" : "value-block"}">${item.label}</span>
      `).join("")}
    </div>
  `;
}

export function renderEquationVisual(visual, options = {}) {
  const { left = [], right = [] } = visual.params || {};
  return `
    <div class="equation-visual" aria-label="方程等量图">
      ${renderSide(left, "equation-side equation-side--left")}
      <span class="equals-bar">=</span>
      ${renderSide(right, "equation-side equation-side--right")}
    </div>
  `;
}