/**
 * Direction visual renderer
 */

export function renderDirectionVisual(visual, options = {}) {
  const { route = [], directions = [] } = visual.params || {};
  const segments = route.length ? route : directions;

  return `
    <svg viewBox="0 0 280 280" aria-label="方向路线图">
      <text x="140" y="20" text-anchor="middle">N</text>
      <text x="260" y="145" text-anchor="middle">E</text>
      <text x="140" y="270" text-anchor="middle">S</text>
      <text x="20" y="145" text-anchor="middle">W</text>
      ${segments.map((segment, index) => `
        <g class="route-segment route-segment--${index}">
          <line x1="140" y1="140" x2="${140 + (index + 1) * 20}" y2="${140 - (index + 1) * 16}" />
          <text x="${150 + index * 26}" y="${120 - index * 18}">${segment.label || segment.heading}</text>
        </g>
      `).join("")}
    </svg>
  `;
}