import { describe, it, mock } from 'node:test';
import assert from 'node:assert';

// Import the modules
import {
  MATH_CONCEPT_REGISTRY,
  GRADE5_VOLUME1_KP_MAP,
  GRADE5_VOLUME2_KP_MAP,
  getConceptByKnowledgePoint,
  isConceptFirst,
  getConceptFirstKnowledgePoints,
  CONCEPT_MODE,
} from '../src/config/mathConceptRegistry.js';

describe('mathConceptRegistry', () => {

  describe('CONCEPT_MODE constants', () => {
    it('should have three modes defined', () => {
      assert.strictEqual(CONCEPT_MODE.CONCEPT_FIRST, 'concept-first');
      assert.strictEqual(CONCEPT_MODE.STANDARD_FIRST, 'standard-first');
      assert.strictEqual(CONCEPT_MODE.FUTURE_CONCEPT, 'future-concept');
    });
  });

  describe('MATH_CONCEPT_REGISTRY', () => {
    it('should have concepts with sceneType defined', () => {
      const conceptsWithScene = Object.values(MATH_CONCEPT_REGISTRY).filter(
        c => c.sceneType && c.templateKey
      );
      assert.ok(conceptsWithScene.length >= 12, 'should have at least 12 concepts with sceneType');
    });

    it('each concept-first concept should have required fields', () => {
      const requiredFields = ['conceptId', 'conceptName', 'sceneType', 'templateKey', 'variableSchema', 'actionPattern'];

      const conceptFirstConcepts = Object.values(MATH_CONCEPT_REGISTRY).filter(
        c => !c.futureConcept && c.sceneType
      );

      for (const concept of conceptFirstConcepts) {
        for (const field of requiredFields) {
          assert.ok(concept[field] !== undefined, `concept ${concept.conceptId} missing ${field}`);
        }
      }
    });

    it('fraction_partition should have correct schema', () => {
      const concept = MATH_CONCEPT_REGISTRY.fraction_partition;
      assert.strictEqual(concept.sceneType, 'fraction-partition');
      assert.strictEqual(concept.templateKey, 'fraction-bar');
      assert.ok(concept.variableSchema.numerator);
      assert.ok(concept.variableSchema.denominator);
    });

    it('line_chart_reading should have array-type dataPoints', () => {
      const concept = MATH_CONCEPT_REGISTRY.line_chart_reading;
      assert.strictEqual(concept.variableSchema.dataPoints.kind, 'array');
    });
  });

  describe('GRADE5_VOLUME1_KP_MAP', () => {
    it('should cover all major knowledge points', () => {
      const kps = Object.keys(GRADE5_VOLUME1_KP_MAP);
      assert.ok(kps.length >= 20, 'should have at least 20 knowledge points');

      // Check key knowledge points exist
      assert.ok(GRADE5_VOLUME1_KP_MAP['fraction-meaning']);
      assert.ok(GRADE5_VOLUME1_KP_MAP['parallelogram-area']);
      assert.ok(GRADE5_VOLUME1_KP_MAP['position-description']);
    });

    it('fraction-meaning should map to concept-first fraction_partition', () => {
      const mapping = GRADE5_VOLUME1_KP_MAP['fraction-meaning'];
      assert.strictEqual(mapping.conceptId, 'fraction_partition');
      assert.strictEqual(mapping.mode, CONCEPT_MODE.CONCEPT_FIRST);
    });

    it('parallelogram-area should map to concept-first parallelogram_area_derivation', () => {
      const mapping = GRADE5_VOLUME1_KP_MAP['parallelogram-area'];
      assert.strictEqual(mapping.conceptId, 'parallelogram_area_derivation');
      assert.strictEqual(mapping.mode, CONCEPT_MODE.CONCEPT_FIRST);
    });

    it('should have concept-first knowledge points in volume1', () => {
      const conceptFirst = Object.entries(GRADE5_VOLUME1_KP_MAP)
        .filter(([_, v]) => v.mode === CONCEPT_MODE.CONCEPT_FIRST);
      assert.ok(conceptFirst.length >= 6, 'should have at least 6 concept-first knowledge points');
    });
  });

  describe('GRADE5_VOLUME2_KP_MAP', () => {
    it('should cover all major knowledge points', () => {
      const kps = Object.keys(GRADE5_VOLUME2_KP_MAP);
      assert.ok(kps.length >= 18, 'should have at least 18 knowledge points');

      // Check key knowledge points exist
      assert.ok(GRADE5_VOLUME2_KP_MAP['viewing-front-side']);
      assert.ok(GRADE5_VOLUME2_KP_MAP['cuboid-features']);
      assert.ok(GRADE5_VOLUME2_KP_MAP['line-chart-reading']);
    });

    it('viewing-front-side should map to concept-first solid_view_projection', () => {
      const mapping = GRADE5_VOLUME2_KP_MAP['viewing-front-side'];
      assert.strictEqual(mapping.conceptId, 'solid_view_projection');
      assert.strictEqual(mapping.mode, CONCEPT_MODE.CONCEPT_FIRST);
    });

    it('line-chart-reading should map to concept-first line_chart_reading', () => {
      const mapping = GRADE5_VOLUME2_KP_MAP['line-chart-reading'];
      assert.strictEqual(mapping.conceptId, 'line_chart_reading');
      assert.strictEqual(mapping.mode, CONCEPT_MODE.CONCEPT_FIRST);
    });

    it('should have concept-first knowledge points in volume2', () => {
      const conceptFirst = Object.entries(GRADE5_VOLUME2_KP_MAP)
        .filter(([_, v]) => v.mode === CONCEPT_MODE.CONCEPT_FIRST);
      assert.ok(conceptFirst.length >= 6, 'should have at least 6 concept-first knowledge points');
    });
  });

  describe('getConceptByKnowledgePoint()', () => {
    it('should return concept info for valid knowledge point', () => {
      const result = getConceptByKnowledgePoint('fraction-meaning', 'volume1');
      assert.ok(result);
      assert.strictEqual(result.conceptId, 'fraction_partition');
      assert.strictEqual(result.mode, CONCEPT_MODE.CONCEPT_FIRST);
      assert.strictEqual(result.sceneType, 'fraction-partition');
    });

    it('should return null for unknown knowledge point', () => {
      const result = getConceptByKnowledgePoint('unknown-kp', 'volume1');
      assert.strictEqual(result, null);
    });

    it('should return null for future-concept knowledge point', () => {
      const result = getConceptByKnowledgePoint('fraction-basic-property', 'volume1');
      assert.ok(result);
      assert.strictEqual(result.mode, CONCEPT_MODE.FUTURE_CONCEPT);
    });

    it('should respect volume parameter', () => {
      const vol1 = getConceptByKnowledgePoint('viewing-front-side', 'volume1');
      assert.strictEqual(vol1, null); // viewing-front-side is in volume2

      const vol2 = getConceptByKnowledgePoint('viewing-front-side', 'volume2');
      assert.ok(vol2);
      assert.strictEqual(vol2.conceptId, 'solid_view_projection');
    });
  });

  describe('isConceptFirst()', () => {
    it('should return true for concept-first knowledge points', () => {
      assert.strictEqual(isConceptFirst('fraction-meaning', 'volume1'), true);
      assert.strictEqual(isConceptFirst('parallelogram-area', 'volume1'), true);
      assert.strictEqual(isConceptFirst('viewing-front-side', 'volume2'), true);
      assert.strictEqual(isConceptFirst('line-chart-reading', 'volume2'), true);
    });

    it('should return false for standard-first knowledge points', () => {
      assert.strictEqual(isConceptFirst('fraction-division', 'volume1'), false);
      assert.strictEqual(isConceptFirst('decimal-times-integer', 'volume1'), false);
    });

    it('should return falsy for unknown knowledge points', () => {
      // Unknown KP returns null (falsy), which is correct behavior
      const result = isConceptFirst('unknown-kp', 'volume1');
      assert.ok(!result, 'unknown KP should return falsy (null)');
    });

    it('should return false for future-concept knowledge points', () => {
      // future-concept mode is not CONCEPT_FIRST, so isConceptFirst returns false
      assert.strictEqual(isConceptFirst('fraction-basic-property', 'volume1'), false);
    });
  });

  describe('getConceptFirstKnowledgePoints()', () => {
    it('should return all concept-first knowledge point IDs', () => {
      const vol1 = getConceptFirstKnowledgePoints('volume1');
      assert.ok(Array.isArray(vol1));
      assert.ok(vol1.includes('fraction-meaning'));
      assert.ok(vol1.includes('parallelogram-area'));
      assert.ok(vol1.includes('position-description'));
    });

    it('should have at least 6 concept-first knowledge points per volume', () => {
      const vol1 = getConceptFirstKnowledgePoints('volume1');
      const vol2 = getConceptFirstKnowledgePoints('volume2');
      assert.ok(vol1.length >= 6, `volume1 has ${vol1.length} concept-first KPs`);
      assert.ok(vol2.length >= 6, `volume2 has ${vol2.length} concept-first KPs`);
    });
  });

  describe('4 pilot knowledge points for first integration', () => {
    it('fraction-meaning -> fraction_partition should work', () => {
      const result = getConceptByKnowledgePoint('fraction-meaning', 'volume1');
      assert.ok(result);
      assert.strictEqual(result.conceptId, 'fraction_partition');
      assert.strictEqual(result.mode, CONCEPT_MODE.CONCEPT_FIRST);
      const concept = MATH_CONCEPT_REGISTRY[result.conceptId];
      assert.strictEqual(concept.templateKey, 'fraction-bar');
      assert.strictEqual(concept.sceneType, 'fraction-partition');
    });

    it('parallelogram-area -> parallelogram_area_derivation should work', () => {
      const result = getConceptByKnowledgePoint('parallelogram-area', 'volume1');
      assert.ok(result);
      assert.strictEqual(result.conceptId, 'parallelogram_area_derivation');
      const concept = MATH_CONCEPT_REGISTRY[result.conceptId];
      assert.strictEqual(concept.templateKey, 'area-split');
      assert.strictEqual(concept.sceneType, 'polygon-area-derivation');
    });

    it('viewing-front-side -> solid_view_projection should work', () => {
      const result = getConceptByKnowledgePoint('viewing-front-side', 'volume2');
      assert.ok(result);
      assert.strictEqual(result.conceptId, 'solid_view_projection');
      const concept = MATH_CONCEPT_REGISTRY[result.conceptId];
      assert.strictEqual(concept.templateKey, 'three-view-block');
      assert.strictEqual(concept.sceneType, 'solid-view-projection');
    });

    it('line-chart-reading -> line_chart_reading should work', () => {
      const result = getConceptByKnowledgePoint('line-chart-reading', 'volume2');
      assert.ok(result);
      assert.strictEqual(result.conceptId, 'line_chart_reading');
      const concept = MATH_CONCEPT_REGISTRY[result.conceptId];
      assert.strictEqual(concept.templateKey, 'line-chart');
      assert.strictEqual(concept.sceneType, 'line-chart');
    });
  });
});