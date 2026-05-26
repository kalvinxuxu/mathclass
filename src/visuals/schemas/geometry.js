/**
 * Geometry visual schema normalizer
 * Converts legacy { type: "geometry", data: { sceneType, params } } to
 * versioned { type: "geometry-{sceneType}", schemaVersion: 1, payload: {...} }
 */

export function normalizeGeometrySpec(input) {
  // Legacy format: { type: "geometry", data: { sceneType, params } }
  if (input.type === "geometry") {
    const { sceneType = "basic", params = {} } = input.data || {};
    const normalizedType = `geometry-${sceneType.replace(/-/g, "-")}`;
    return {
      type: normalizedType,
      schemaVersion: 1,
      payload: { sceneType, ...params },
      assets: [],
      fallback: {
        text: `几何图: ${sceneType}`,
      },
    };
  }

  // Already versioned: geometry-* (e.g., geometry-parallelogram-area-cut)
  if (input.type && input.type.startsWith("geometry-")) {
    return input;
  }

  return null;
}