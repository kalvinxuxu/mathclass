/**
 * Set/Venn diagram schema normalizer
 * Converts legacy { type: "venn", data: {...} } to
 * versioned { type: "set-venn", schemaVersion: 1, payload: {...} }
 */

export function normalizeSetSpec(input) {
  // Legacy format: { type: "venn", data: { sets, ... } }
  if (input.type === "venn") {
    const { sets = [], labels = [] } = input.data || {};
    return {
      type: "set-venn",
      schemaVersion: 1,
      payload: { sets, labels },
      assets: [],
      fallback: {
        text: `集合图: ${sets.map((s) => s.label || "集合").join("与")}`,
      },
    };
  }

  // Already versioned
  if (input.type === "set-venn") {
    return input;
  }

  return null;
}