/**
 * Coordinate grid visual engine
 * Supports: coordinate-grid (平面直角坐标系)
 *
 * params: { points: [{x, y, label}], gridSize: 5 }
 */

export function renderCoordinateVisual(visual, options = {}) {
  const { points = [], gridSize = 5 } = visual.params || visual.data || {};
  const size = 280;
  const cellSize = size / gridSize;

  let gridLines = "";
  for (let i = 0; i <= gridSize; i++) {
    const pos = i * cellSize;
    gridLines += `<line x1="${pos}" y1="0" x2="${pos}" y2="${size}" stroke="#E0E0E0" stroke-width="1"/>`;
    gridLines += `<line x1="0" y1="${pos}" x2="${size}" y2="${pos}" stroke="#E0E0E0" stroke-width="1"/>`;
  }

  gridLines += `<line x1="0" y1="${size/2}" x2="${size}" y2="${size/2}" stroke="#757575" stroke-width="2"/>`;
  gridLines += `<line x1="${size/2}" y1="0" x2="${size/2}" y2="${size}" stroke="#757575" stroke-width="2"/>`;

  const svgPoints = points.map(p => {
    const px = ((p.x ?? 0) / gridSize) * size;
    const py = size - ((p.y ?? 0) / gridSize) * size;
    return `
      <circle cx="${px}" cy="${py}" r="12" fill="#FF8C5A" stroke="#fff" stroke-width="2"/>
      <text x="${px}" y="${py + 4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">${p.label || `(${p.x},${p.y})`}</text>
    `;
  }).join("");

  return `
    <svg viewBox="0 0 ${size} ${size}" style="width: 100%; max-width: ${size}px;">
      ${gridLines}
      ${svgPoints}
    </svg>
  `;
}