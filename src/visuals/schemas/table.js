/**
 * Table visual schema normalizer
 * Converts legacy table visuals to versioned format
 */

export function normalizeTableSpec(input) {
  // Legacy format: { type: "table", data: { rows, headers } }
  if (input.type === "table" || input.type === "table-read-basic") {
    const { headers = [], rows = [] } = input.data || {};
    return {
      type: "table-read-basic",
      schemaVersion: 1,
      payload: { headers, rows },
      assets: [],
      fallback: {
        text: "表格",
      },
    };
  }

  // Already versioned
  if (input.type === "table-read-basic") {
    return input;
  }

  return null;
}