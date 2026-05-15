/**
 * Set visual renderer
 */

export function renderSetVisual(visual, options = {}) {
  const { sets = [] } = visual.params || {};
  return `
    <svg viewBox="0 0 320 260" aria-label="集合图">
      ${sets.map((set, index) => `
        <circle cx="${set.x}" cy="${set.y}" r="${set.r}" class="set-circle set-circle--${index}" />
        <text x="${set.x}" y="${set.y - set.r - 8}" text-anchor="middle">${set.label}</text>
      `).join("")}
    </svg>
  `;
}