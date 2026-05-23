/**
 * Visual diagram rendering utilities
 * Supports: geometry, equation, set, direction, coordinate, process (plus venn for set)
 */

import { normalizeVisualConfig, withVisualFrame } from "./visualEngines/base.js";
import { renderGeometryVisual } from "./visualEngines/geometry.js";
import { renderEquationVisual } from "./visualEngines/equation.js";
import { renderSetVisual } from "./visualEngines/set.js";
import { renderDirectionVisual } from "./visualEngines/direction.js";
import { renderSymmetryVisual } from "./visualEngines/symmetry.js";
import { renderLineChartVisual } from "./visualEngines/lineChart.js";
import { renderProbabilityVisual } from "./visualEngines/probability.js";

const RENDERERS = {
  geometry: renderGeometryVisual,
  equation: renderEquationVisual,
  set: renderSetVisual,
  direction: renderDirectionVisual,
  symmetry: renderSymmetryVisual,
  coordinate: (visual) => renderCoordinateGrid(visual.params || visual.data),
  process: (visual) => renderProcessDiagram(visual.params || visual.data),
  lineChart: renderLineChartVisual,
  probability: renderProbabilityVisual,
};

export { normalizeVisualConfig } from "./visualEngines/base.js";

/**
 * Render a Venn diagram SVG for set concepts
 * @param {Object} data - { sets: [{label, x, y, r}], intersections: [] }
 * @returns {string} SVG markup
 */
export function renderVennDiagram(data) {
  const { sets = [] } = data;
  const size = 300;
  const svgSets = sets.map((s, i) => {
    const colors = ["rgba(106, 215, 255, 0.3)", "rgba(255, 209, 102, 0.3)", "rgba(117, 224, 166, 0.3)"];
    return `<circle cx="${s.x || 150}" cy="${s.y || 150}" r="${s.r || 80}" fill="${colors[i % colors.length]}" stroke="#1565C0" stroke-width="2"/>`;
  }).join("");

  const labels = sets.map((s, i) => {
    const positions = [[80, 120], [220, 120], [150, 220]];
    return `<text x="${positions[i][0]}" y="${positions[i][1]}" text-anchor="middle" fill="#3D2C1E" font-size="14">${s.label || `Set ${i + 1}`}</text>`;
  }).join("");

  return `
    <svg viewBox="0 0 ${size} ${size}" style="width: 100%; max-width: ${size}px;">
      ${svgSets}
      ${labels}
    </svg>
  `;
}

/**
 * Render a coordinate grid for position concepts
 * @param {Object} data - { points: [{x, y, label}], gridSize: 5 }
 * @returns {string} SVG markup
 */
export function renderCoordinateGrid(data) {
  const { points = [], gridSize = 5 } = data;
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

/**
 * Render a direction diagram
 * @param {Object} data - { origin: {x, y}, directions: [{angle, label, distance}] }
 * @returns {string} SVG markup
 */
export function renderDirectionDiagram(data) {
  const { directions = [] } = data;
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 100;

  const sectors = [];
  for (let i = 0; i < 8; i++) {
    const angle1 = (i * 45 - 90) * Math.PI / 180;
    const angle2 = ((i + 1) * 45 - 90) * Math.PI / 180;
    const x1 = cx + radius * Math.cos(angle1);
    const y1 = cy + radius * Math.sin(angle1);
    const x2 = cx + radius * Math.cos(angle2);
    const y2 = cy + radius * Math.sin(angle2);
    sectors.push(`<path d="M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${0} 1 ${x2} ${y2} Z" fill="rgba(106, 215, 255, 0.1)" stroke="#7BBFFF" stroke-width="1"/>`);
  }

  const centerDot = `<circle cx="${cx}" cy="${cy}" r="8" fill="#FF8C5A"/>`;

  const dirLabels = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const labelElements = dirLabels.map((label, i) => {
    const angle = (i * 45 - 90) * Math.PI / 180;
    const lx = cx + (radius + 20) * Math.cos(angle);
    const ly = cy + (radius + 20) * Math.sin(angle);
    return `<text x="${lx}" y="${ly}" text-anchor="middle" fill="#757575" font-size="12">${label}</text>`;
  }).join("");

  const directionIndicators = directions.map(d => {
    const angle = ((d.angle ?? 0) - 90) * Math.PI / 180;
    const dist = (d.distance ?? 1) * radius * 0.7;
    const dx = cx + dist * Math.cos(angle);
    const dy = cy + dist * Math.sin(angle);
    return `<line x1="${cx}" y1="${cy}" x2="${dx}" y2="${dy}" stroke="#FF8C5A" stroke-width="3" stroke-linecap="round"/>
            <circle cx="${dx}" cy="${dy}" r="6" fill="#FF8C5A"/>
            <text x="${dx}" y="${dy - 12}" text-anchor="middle" fill="#424242" font-size="11">${d.label || ""}</text>`;
  }).join("");

  return `
    <svg viewBox="0 0 ${size} ${size}" style="width: 100%; max-width: ${size}px;">
      ${sectors.join("")}
      ${centerDot}
      ${labelElements}
      ${directionIndicators}
    </svg>
  `;
}

/**
 * Render a process/flow diagram for decimal multiplication steps
 * @param {Object} data - { steps: [{label, description}] }
 * @returns {string} HTML markup
 */
export function renderProcessDiagram(data) {
  const { steps = [] } = data;
  if (!steps.length) return "";

  const stepElements = steps.map((step, i) => `
    <div class="process-step" style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
      <div class="process-step__number" style="width: 32px; height: 32px; border-radius: 50%; background: #FF8C5A; color: white; display: grid; place-items: center; font-weight: bold;">${i + 1}</div>
      <div class="process-step__content">
        <div class="process-step__label" style="font-weight: 600; color: #212121;">${step.label}</div>
        <div class="process-step__desc" style="font-size: 0.9rem; color: #757575;">${step.description}</div>
      </div>
    </div>
  `).join("<div style='margin-left: 16px; border-left: 2px solid #E0E0E0; height: 20px;'></div>");

  return `<div class="process-diagram" style="padding: 16px;">${stepElements}</div>`;
}

/**
 * Dispatch to correct renderer based on visual type
 * @param {Object} visual - { type: string, data: object }
 * @returns {string} Rendered visual markup
 */
export function renderVisual(visual, options = {}) {
  const normalized = normalizeVisualConfig(visual);
  if (!normalized) return "";

  const renderer = RENDERERS[normalized.domain];
  if (!renderer) return "";

  return withVisualFrame(
    normalized.domain,
    renderer(normalized, options),
  );
}
