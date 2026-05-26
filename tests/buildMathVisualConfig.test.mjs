import { describe, it } from 'node:test';
import assert from 'node:assert';

import {
  buildMathVisualConfig,
  getDefaultVisualConfig,
  conceptExists,
  getAllConceptFirstConcepts,
} from '../src/utils/buildMathVisualConfig.js';

describe('buildMathVisualConfig', () => {

  describe('basic return structure', () => {
    it('should return null for non-concept-first knowledge points', () => {
      const result = buildMathVisualConfig('fraction-division', { volume: 'volume1' });
      assert.strictEqual(result, null);
    });

    it('should return null for unknown knowledge points', () => {
      const result = buildMathVisualConfig('unknown-kp', { volume: 'volume1' });
      assert.strictEqual(result, null);
    });

    it('should return object with interaction/visual/actions/metadata for concept-first', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(result);
      assert.ok(result.interaction);
      assert.ok(result.visual);
      assert.ok(result.actions);
      assert.ok(result.metadata);
    });
  });

  describe('metadata correctness', () => {
    it('fraction-meaning should have correct metadata', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.strictEqual(result.metadata.conceptId, 'fraction_partition');
      assert.strictEqual(result.metadata.conceptName, '分数的意义与分割');
      assert.strictEqual(result.metadata.sceneType, 'fraction-partition');
      assert.strictEqual(result.metadata.templateKey, 'fraction-bar');
      assert.strictEqual(result.metadata.mode, 'concept-first');
    });

    it('parallelogram-area should have correct metadata', () => {
      const result = buildMathVisualConfig('parallelogram-area', { volume: 'volume1' });
      assert.strictEqual(result.metadata.conceptId, 'parallelogram_area_derivation');
      assert.strictEqual(result.metadata.sceneType, 'polygon-area-derivation');
      assert.strictEqual(result.metadata.templateKey, 'area-split');
    });

    it('viewing-front-side should have correct metadata', () => {
      const result = buildMathVisualConfig('viewing-front-side', { volume: 'volume2' });
      assert.strictEqual(result.metadata.conceptId, 'solid_view_projection');
      assert.strictEqual(result.metadata.sceneType, 'solid-view-projection');
      assert.strictEqual(result.metadata.templateKey, 'three-view-block');
    });

    it('line-chart-reading should have correct metadata', () => {
      const result = buildMathVisualConfig('line-chart-reading', { volume: 'volume2' });
      assert.strictEqual(result.metadata.conceptId, 'line_chart_reading');
      assert.strictEqual(result.metadata.sceneType, 'line-chart');
      assert.strictEqual(result.metadata.templateKey, 'line-chart');
    });
  });

  describe('interaction structure', () => {
    it('should return interaction with templateKey', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(result.interaction.templateKey);
      assert.strictEqual(result.interaction.kind, result.interaction.templateKey);
    });

    it('should return interaction with templateOptions array', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(Array.isArray(result.interaction.templateOptions));
      assert.ok(result.interaction.templateOptions.length > 0);
    });

    it('should return interaction with conceptAction', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(result.interaction.conceptAction);
    });

    it('should return interaction with prompt and hint', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(typeof result.interaction.prompt === 'string');
      assert.ok(typeof result.interaction.hint === 'string');
    });

    it('should return interaction with label', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(result.interaction.label);
    });
  });

  describe('visual structure', () => {
    it('should return visual with domain math', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.strictEqual(result.visual.domain, 'math');
    });

    it('should return visual with correct sceneType', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.strictEqual(result.visual.sceneType, 'fraction-partition');
    });

    it('should return visual with params object', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(typeof result.visual.params === 'object');
    });

    it('should return visual with empty annotations and steps', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(Array.isArray(result.visual.steps));
      assert.ok(typeof result.visual.annotations === 'object');
    });
  });

  describe('actions structure', () => {
    it('should return actions array with steps', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.ok(Array.isArray(result.actions));
      assert.ok(result.actions.length > 0);
    });

    it('each action should have step, action, params', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      for (const action of result.actions) {
        assert.ok(typeof action.step === 'number');
        assert.ok(typeof action.action === 'string');
        assert.ok(typeof action.params === 'object');
      }
    });

    it('actions should follow actionPattern', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      const expectedPattern = ['intro', 'partition', 'highlight-result'];
      const actualPattern = result.actions.map(a => a.action);
      assert.deepStrictEqual(actualPattern, expectedPattern);
    });
  });

  describe('parameter resolution', () => {
    it('should use default params when none provided', () => {
      const result = buildMathVisualConfig('fraction-meaning', { volume: 'volume1' });
      assert.strictEqual(result.visual.params.numerator, 3);
      assert.strictEqual(result.visual.params.denominator, 4);
    });

    it('should override params with provided params', () => {
      const result = buildMathVisualConfig('fraction-meaning', {
        volume: 'volume1',
        params: { numerator: 5, denominator: 7 },
      });
      assert.strictEqual(result.visual.params.numerator, 5);
      assert.strictEqual(result.visual.params.denominator, 7);
    });

    it('should use context params as fallback', () => {
      const result = buildMathVisualConfig('fraction-meaning', {
        volume: 'volume1',
        context: { numerator: 2, denominator: 5 },
      });
      assert.strictEqual(result.visual.params.numerator, 2);
      assert.strictEqual(result.visual.params.denominator, 5);
    });

    it('params should override context', () => {
      const result = buildMathVisualConfig('fraction-meaning', {
        volume: 'volume1',
        context: { numerator: 2, denominator: 5 },
        params: { numerator: 9 },
      });
      assert.strictEqual(result.visual.params.numerator, 9);
      assert.strictEqual(result.visual.params.denominator, 5);
    });
  });

  describe('parameter validation', () => {
    it('should fallback to default for out-of-range params', () => {
      const result = buildMathVisualConfig('fraction-meaning', {
        volume: 'volume1',
        params: { numerator: 999 }, // out of range
      });
      // Should use default value since 999 is out of schema range (1-12)
      assert.strictEqual(result.visual.params.numerator, 3); // default
    });

    it('should handle invalid enum values', () => {
      const result = buildMathVisualConfig('axial-symmetry', {
        volume: 'volume2',
        params: { shapeType: 'invalid-shape' },
      });
      // Should fallback to default
      assert.strictEqual(result.visual.params.shapeType, 'rectangle'); // default
    });

    it('should accept valid params within range', () => {
      const result = buildMathVisualConfig('parallelogram-area', {
        volume: 'volume1',
        params: { base: 8, height: 5 },
      });
      assert.strictEqual(result.visual.params.base, 8);
      assert.strictEqual(result.visual.params.height, 5);
    });
  });

  describe('all 4 pilot concepts', () => {
    const pilots = [
      { kp: 'fraction-meaning', vol: 'volume1', expected: { conceptId: 'fraction_partition', templateKey: 'fraction-bar', sceneType: 'fraction-partition' } },
      { kp: 'parallelogram-area', vol: 'volume1', expected: { conceptId: 'parallelogram_area_derivation', templateKey: 'area-split', sceneType: 'polygon-area-derivation' } },
      { kp: 'viewing-front-side', vol: 'volume2', expected: { conceptId: 'solid_view_projection', templateKey: 'three-view-block', sceneType: 'solid-view-projection' } },
      { kp: 'line-chart-reading', vol: 'volume2', expected: { conceptId: 'line_chart_reading', templateKey: 'line-chart', sceneType: 'line-chart' } },
    ];

    for (const pilot of pilots) {
      it(`${pilot.kp} should produce stable output structure`, () => {
        const result = buildMathVisualConfig(pilot.kp, { volume: pilot.vol });
        assert.ok(result);
        assert.strictEqual(result.metadata.conceptId, pilot.expected.conceptId);
        assert.strictEqual(result.metadata.templateKey, pilot.expected.templateKey);
        assert.strictEqual(result.metadata.sceneType, pilot.expected.sceneType);
      });

      it(`${pilot.kp} should produce same output on repeated calls`, () => {
        const result1 = buildMathVisualConfig(pilot.kp, { volume: pilot.vol });
        const result2 = buildMathVisualConfig(pilot.kp, { volume: pilot.vol });
        assert.deepStrictEqual(result1.metadata, result2.metadata);
        assert.deepStrictEqual(result1.visual.params, result2.visual.params);
      });
    }
  });
});

describe('getDefaultVisualConfig()', () => {
  it('should return default config for existing concept', () => {
    const config = getDefaultVisualConfig('fraction_partition');
    assert.ok(config);
    assert.strictEqual(config.sceneType, 'fraction-partition');
    assert.strictEqual(config.templateKey, 'fraction-bar');
  });

  it('should return null for non-existent concept', () => {
    const config = getDefaultVisualConfig('non_existent_concept');
    assert.strictEqual(config, null);
  });
});

describe('conceptExists()', () => {
  it('should return true for existing concepts', () => {
    assert.strictEqual(conceptExists('fraction_partition'), true);
    assert.strictEqual(conceptExists('line_chart_reading'), true);
  });

  it('should return false for non-existent concepts', () => {
    assert.strictEqual(conceptExists('non_existent'), false);
  });
});

describe('getAllConceptFirstConcepts()', () => {
  it('should return 13 concept-first concepts', () => {
    const concepts = getAllConceptFirstConcepts();
    assert.strictEqual(concepts.length, 13);
  });

  it('should exclude future concepts', () => {
    const concepts = getAllConceptFirstConcepts();
    const hasFuture = concepts.some(c => c.futureConcept === true);
    assert.strictEqual(hasFuture, false);
  });
});