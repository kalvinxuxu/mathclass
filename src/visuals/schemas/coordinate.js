/**
 * Coordinate visual schema normalizer
 * Converts legacy { type: "coordinate", data: {...} } to
 * versioned { type: "coordinate-grid-basic", schemaVersion: 1, payload: {...} }
 */

export function normalizeCoordinateSpec(input) {
  // Legacy format: { type: "coordinate", data: { points, gridSize, ... } }
  if (input.type === "coordinate") {
    const { points = [], gridSize = 5, origin = "bottom-left" } = input.data || {};
    return {
      type: "coordinate-grid-basic",
      schemaVersion: 1,
      payload: { points, gridSize, origin },
      domain: "coordinate",
      assets: [],
      fallback: {
        text: `坐标图: ${points.map((p) => `点${p.label || ""}(${p.x},${p.y})`).join("，")}`,
      },
    };
  }

  // Already versioned coordinate-grid-basic
  if (input.type === "coordinate-grid-basic") {
    return input;
  }

  // Future coordinate types
  if (input.type === "coordinate-quadrant") {
    return {
      type: "coordinate-quadrant",
      schemaVersion: 1,
      payload: input.data || {},
      assets: [],
      fallback: { text: "直角坐标系" },
    };
  }

  return null;
}