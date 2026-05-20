/**
 * Exercise interaction type recommendations
 * This module maps knowledge point IDs to recommended interaction template types
 */

/**
 * Get the recommended interaction type for a knowledge point
 * @param {string|undefined} knowledgePointId
 * @returns {string|null} recommended template key or null
 */
export function getRecommendedInteractionType(knowledgePointId) {
  if (!knowledgePointId) return null;

  // Map knowledge points to recommended interaction types
  const typeMap = {
    "fraction-meaning": "grid-select",
    "fraction-division": "grid-select",
    "proper-improper-fraction": "grid-select",
    "fraction-basic-property": "grid-select",
    "fraction-reduction": "grid-select",
    "common-denominator": "grid-select",
    "fraction-decimal-conversion": "grid-select",
    "decimal-times-integer": "grid-select",
    "decimal-times-decimal": "grid-select",
    "decimal-multiplication-law": "grid-select",
    "decimal-multiplication-application": "grid-select",
    "position-description": "connection",
    "direction-and-distance": "connection",
    "position-application": "connection",
    "probability-concept": "grid-select",
    "probability-expression": "grid-select",
    "algebraic-expression": "sorting",
    "equation-concept": "sorting",
    "solve-simple-equation": "sorting",
    "equation-application": "sorting",
  };

  return typeMap[knowledgePointId] || null;
}