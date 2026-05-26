/**
 * Visual Spec Normalizer
 *
 * Converts legacy visual configs into versioned spec format:
 * { type, schemaVersion, payload, assets, fallback }
 *
 * New spec format provides:
 * - Explicit schema versioning for future compatibility
 * - Normalized payload structure per visual type
 * - Asset tracking for generated resources
 * - Fallback text for accessibility
 */

import { normalizeCoordinateSpec } from "./schemas/coordinate.js";
import { normalizeSetSpec } from "./schemas/set.js";
import { normalizeGeometrySpec } from "./schemas/geometry.js";
import { normalizeTableSpec } from "./schemas/table.js";

const normalizers = {
  coordinate: normalizeCoordinateSpec,
  venn: normalizeSetSpec,
  geometry: normalizeGeometrySpec,
  table: normalizeTableSpec,
  "table-read-basic": normalizeTableSpec,
};

/**
 * Normalize a visual config to the versioned spec format.
 * @param {Object} input - Legacy or versioned visual config
 * @returns {Object|null} Versioned spec or null if unrecognizable
 */
export function normalizeVisualSpec(input) {
  if (!input) return null;

  // Already versioned: has type, schemaVersion, and payload
  if (input.schemaVersion && input.type && input.payload) {
    return input;
  }

  // Route to appropriate normalizer by type
  const normalizer = normalizers[input.type];
  if (!normalizer) {
    return null;
  }

  return normalizer(input);
}