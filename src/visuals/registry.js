/**
 * Visual Spec Registry
 *
 * Central dispatcher for versioned visual specs.
 * Routes spec.type to appropriate renderer via lookup table.
 */

import { normalizeVisualSpec } from "./normalize.js";
import { renderCoordinateVisual } from "../utils/visualEngines/coordinate.js";
import { renderSetVisual } from "../utils/visualEngines/set.js";
import { renderGeometryVisual } from "../utils/visualEngines/geometry.js";
import { renderDirectionVisual } from "../utils/visualEngines/direction.js";
import { renderProcessVisual } from "../utils/visualEngines/process.js";
import { renderEquationVisual } from "../utils/visualEngines/equation.js";
import { renderLineChartVisual } from "../utils/visualEngines/lineChart.js";
import { renderSymmetryVisual } from "../utils/visualEngines/symmetry.js";
import { renderProbabilityVisual } from "../utils/visualEngines/probability.js";

const renderers = {
  "coordinate-grid-basic": renderCoordinateVisual,
  "coordinate-quadrant": renderCoordinateVisual,
  "set-venn": renderSetVisual,
  "geometry-parallelogram-area-cut": renderGeometryVisual,
  "geometry-cuboid-features": renderGeometryVisual,
  "geometry-basic": renderGeometryVisual,
  "direction-basic": renderDirectionVisual,
  "process-basic": renderProcessVisual,
  "equation-balance-basic": renderEquationVisual,
  "lineChart-basic": renderLineChartVisual,
  "symmetry-axial": renderSymmetryVisual,
  "probability-balls": renderProbabilityVisual,
  "probability-spinner": renderProbabilityVisual,
};

const domainMap = {
  "coordinate-grid-basic": "coordinate",
  "coordinate-quadrant": "coordinate",
  "set-venn": "set",
};

/**
 * Render a versioned visual spec to HTML markup.
 * @param {Object} spec - Versioned visual spec { type, schemaVersion, payload, assets, fallback }
 * @param {Object} options - Render options passed to renderer
 * @returns {string} HTML markup or fallback text
 */
export function renderVisualSpec(input, options = {}) {
  if (!input) return "";

  // Normalize to versioned spec format
  const spec = normalizeVisualSpec(input);
  if (!spec) return "";

  const render = renderers[spec.type];
  if (!render) {
    // Fall back to fallback text if renderer not found
    return `<div class="visual-fallback">${spec.fallback?.text || ""}</div>`;
  }

  const domain = domainMap[spec.type] || spec.type.split("-")[0];

  // Wrap spec payload as params for backward-compatible renderer interface
  const rendererInput = {
    ...spec,
    params: spec.payload || {},
    data: spec.payload || {},
  };

  // Wrap renderer output with visual frame
  return withVisualFrame(domain, render(rendererInput, options));
}

function withVisualFrame(domain, markup) {
  return `<div class="lesson-visual" data-visual-domain="${domain}">${markup}</div>`;
}