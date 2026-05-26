/**
 * 五年级数学 Concept Registry
 * 职责：
 * - 定义稳定的 concept
 * - 建立 knowledgePointId -> conceptId 映射
 * - 定义每个 concept 的 sceneType、templateKey、参数 schema、默认 presets、teacher action 模板
 *
 * 接入模式：
 * - concept-first: 直接进入 registry 约束
 * - standard-first: 沿用当前普通 lesson 生成方式
 * - future-concept: 只登记方向，暂不接入
 */

export const CONCEPT_MODE = {
  CONCEPT_FIRST: 'concept-first',
  STANDARD_FIRST: 'standard-first',
  FUTURE_CONCEPT: 'future-concept',
};

// ============================================================
// 第一阶段 12 个 concept-first concepts
// ============================================================

export const MATH_CONCEPT_REGISTRY = {
  // 1. 分数的意义 - 分数条分割
  fraction_partition: {
    conceptId: 'fraction_partition',
    conceptName: '分数的意义与分割',
    sceneType: 'fraction-partition',
    templateKey: 'fraction-bar',
    variableSchema: {
      numerator: { kind: 'integer', min: 1, max: 12, default: 3 },
      denominator: { kind: 'integer', min: 2, max: 12, default: 4 },
    },
    presets: [],
    actionPattern: ['intro', 'partition', 'highlight-result'],
  },

  // 2. 用数对表示位置
  coordinate_position: {
    conceptId: 'coordinate_position',
    conceptName: '用数对表示位置',
    sceneType: 'coordinate-grid',
    templateKey: 'grid-coordinate',
    variableSchema: {
      columns: { kind: 'integer', min: 5, max: 10, default: 6 },
      rows: { kind: 'integer', min: 5, max: 10, default: 6 },
      highlightX: { kind: 'integer', min: 1, max: 10, default: 3 },
      highlightY: { kind: 'integer', min: 1, max: 10, default: 2 },
    },
    presets: [],
    actionPattern: ['intro', 'mark-point', 'label-coordinate'],
  },

  // 3. 方向与距离
  direction_distance: {
    conceptId: 'direction_distance',
    conceptName: '方向与距离',
    sceneType: 'direction-distance',
    templateKey: 'compass-navigation',
    variableSchema: {
      originX: { kind: 'number', min: 0, max: 10, default: 0 },
      originY: { kind: 'number', min: 0, max: 10, default: 0 },
      angle: { kind: 'number', min: 0, max: 360, default: 45 },
      distance: { kind: 'number', min: 1, max: 10, default: 5 },
    },
    presets: [],
    actionPattern: ['intro', 'draw-angle', 'mark-destination'],
  },

  // 4. 平行四边形的面积
  parallelogram_area_derivation: {
    conceptId: 'parallelogram_area_derivation',
    conceptName: '平行四边形的面积',
    sceneType: 'polygon-area-derivation',
    templateKey: 'area-split',
    variableSchema: {
      base: { kind: 'number', min: 1, max: 20, default: 6 },
      height: { kind: 'number', min: 1, max: 20, default: 4 },
    },
    presets: [],
    actionPattern: ['intro', 'draw-height', 'transform-to-rectangle'],
  },

  // 5. 三角形的面积
  triangle_area_derivation: {
    conceptId: 'triangle_area_derivation',
    conceptName: '三角形的面积',
    sceneType: 'polygon-area-derivation',
    templateKey: 'triangle-area-split',
    variableSchema: {
      base: { kind: 'number', min: 1, max: 20, default: 6 },
      height: { kind: 'number', min: 1, max: 20, default: 4 },
    },
    presets: [],
    actionPattern: ['intro', 'duplicate-triangle', 'form-parallelogram'],
  },

  // 6. 梯形的面积
  trapezoid_area_derivation: {
    conceptId: 'trapezoid_area_derivation',
    conceptName: '梯形的面积',
    sceneType: 'polygon-area-derivation',
    templateKey: 'trapezoid-area-split',
    variableSchema: {
      upperBase: { kind: 'number', min: 1, max: 10, default: 3 },
      lowerBase: { kind: 'number', min: 2, max: 15, default: 6 },
      height: { kind: 'number', min: 1, max: 10, default: 4 },
    },
    presets: [],
    actionPattern: ['intro', 'duplicate-trapezoid', 'form-parallelogram'],
  },

  // 7. 组合图形的面积
  composite_area_decomposition: {
    conceptId: 'composite_area_decomposition',
    conceptName: '组合图形的面积',
    sceneType: 'composite-area',
    templateKey: 'area-decomposition',
    variableSchema: {
      shapeType: { kind: 'enum', values: ['L-shape', 'T-shape', 'cross'], default: 'L-shape' },
    },
    presets: [],
    actionPattern: ['intro', 'decompose', 'calculate-each', 'sum'],
  },

  // 8. 从不同方向观察物体
  solid_view_projection: {
    conceptId: 'solid_view_projection',
    conceptName: '从不同方向观察物体',
    sceneType: 'solid-view-projection',
    templateKey: 'three-view-block',
    variableSchema: {
      blockCount: { kind: 'integer', min: 1, max: 6, default: 3 },
      showFront: { kind: 'boolean', default: true },
      showSide: { kind: 'boolean', default: true },
      showTop: { kind: 'boolean', default: true },
    },
    presets: [],
    actionPattern: ['intro', 'show-front', 'show-side', 'show-top'],
  },

  // 9. 长方体的认识
  cuboid_structure: {
    conceptId: 'cuboid_structure',
    conceptName: '长方体的认识',
    sceneType: 'cuboid-structure',
    templateKey: 'general-board',
    variableSchema: {
      length: { kind: 'integer', min: 1, max: 10, default: 4 },
      width: { kind: 'integer', min: 1, max: 10, default: 3 },
      height: { kind: 'integer', min: 1, max: 10, default: 2 },
    },
    presets: [],
    actionPattern: ['intro', 'highlight-face', 'highlight-edge', 'highlight-vertex', 'compare'],
  },

  // 10. 长方体和正方体的表面积
  cuboid_surface_area: {
    conceptId: 'cuboid_surface_area',
    conceptName: '长方体和正方体的表面积',
    sceneType: 'cuboid-surface-area',
    templateKey: 'net-diagram',
    variableSchema: {
      length: { kind: 'integer', min: 1, max: 10, default: 4 },
      width: { kind: 'integer', min: 1, max: 10, default: 3 },
      height: { kind: 'integer', min: 1, max: 10, default: 2 },
    },
    presets: [],
    actionPattern: ['intro', 'unfold-net', 'label-each-face', 'calculate-sum'],
  },

  // 11. 轴对称图形
  axial_symmetry: {
    conceptId: 'axial_symmetry',
    conceptName: '轴对称图形',
    sceneType: 'axial-symmetry',
    templateKey: 'symmetry-axis',
    variableSchema: {
      shapeType: { kind: 'enum', values: ['rectangle', 'triangle', 'pentagon', 'custom'], default: 'rectangle' },
      axisCount: { kind: 'integer', min: 1, max: 4, default: 2 },
    },
    presets: [],
    actionPattern: ['intro', 'draw-axis', 'reflect-shape', 'verify'],
  },

  // 12. 认识折线统计图
  line_chart_reading: {
    conceptId: 'line_chart_reading',
    conceptName: '认识折线统计图',
    sceneType: 'line-chart',
    templateKey: 'line-chart',
    variableSchema: {
      dataPoints: { kind: 'array', default: [120, 135, 150, 145, 160] },
      timeLabels: { kind: 'array', default: ['1月', '2月', '3月', '4月', '5月'] },
      yAxisMax: { kind: 'number', default: 200 },
    },
    presets: [],
    actionPattern: ['intro', 'plot-points', 'connect-line', 'highlight-trend'],
  },

  // 13. 位置与方向的应用（路线应用）
  coordinate_route_application: {
    conceptId: 'coordinate_route_application',
    conceptName: '位置与方向的应用',
    sceneType: 'coordinate-route',
    templateKey: 'route-planning',
    variableSchema: {
      waypoints: { kind: 'array', default: [[0, 0], [3, 2], [5, 4]] },
      showGrid: { kind: 'boolean', default: true },
      showDistance: { kind: 'boolean', default: true },
      showDirection: { kind: 'boolean', default: true },
    },
    presets: [],
    actionPattern: ['intro', 'mark-start', 'plot-waypoints', 'draw-route', 'calculate-total'],
  },

  // ============================================================
  // standard-first concepts（已登记但沿用当前生成方式）
  // ============================================================

  fraction_as_division: {
    conceptId: 'fraction_as_division',
    conceptName: '分数与除法',
    sceneType: 'fraction-division',
    templateKey: 'division-expression',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  fraction_compare_range: {
    conceptId: 'fraction_compare_range',
    conceptName: '真分数和假分数',
    sceneType: 'fraction-compare',
    templateKey: 'fraction-number-line',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  fraction_decimal_conversion: {
    conceptId: 'fraction_decimal_conversion',
    conceptName: '分数和小数的互化',
    sceneType: 'fraction-decimal',
    templateKey: 'conversion-diagram',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  decimal_multiplication: {
    conceptId: 'decimal_multiplication',
    conceptName: '小数乘法',
    sceneType: 'decimal-operation',
    templateKey: 'vertical-calculation',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  operation_laws: {
    conceptId: 'operation_laws',
    conceptName: '乘法运算定律',
    sceneType: 'operation-laws',
    templateKey: 'law-demonstration',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  probability_intuition: {
    conceptId: 'probability_intuition',
    conceptName: '可能性的大小',
    sceneType: 'probability',
    templateKey: 'probability-ball',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  algebraic_symbolization: {
    conceptId: 'algebraic_symbolization',
    conceptName: '用字母表示数',
    sceneType: 'algebra-intro',
    templateKey: 'variable-expression',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  equation_balance_intro: {
    conceptId: 'equation_balance_intro',
    conceptName: '方程的意义',
    sceneType: 'balance-scale',
    templateKey: 'scale-equation',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  equation_word_problem: {
    conceptId: 'equation_word_problem',
    conceptName: '方程的应用',
    sceneType: 'word-problem',
    templateKey: 'problem-solving',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  set_venn_intro: {
    conceptId: 'set_venn_intro',
    conceptName: '集合',
    sceneType: 'venn-diagram',
    templateKey: 'venn-intersection',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  factor_multiple_relation: {
    conceptId: 'factor_multiple_relation',
    conceptName: '因数和倍数的意义',
    sceneType: 'factor-multiple',
    templateKey: 'relationship-diagram',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  factor_enumeration: {
    conceptId: 'factor_enumeration',
    conceptName: '找一个数的因数',
    sceneType: 'factor-enum',
    templateKey: 'factor-list',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  prime_composite_classification: {
    conceptId: 'prime_composite_classification',
    conceptName: '质数和合数',
    sceneType: 'number-classify',
    templateKey: 'prime-sieve',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  mixed_number_operations: {
    conceptId: 'mixed_number_operations',
    conceptName: '带分数的加法和减法',
    sceneType: 'mixed-number',
    templateKey: 'mixed-operation',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  weighing_logic: {
    conceptId: 'weighing_logic',
    conceptName: '找次品问题',
    sceneType: 'weighing',
    templateKey: 'balance-weigh',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  optimization_schedule: {
    conceptId: 'optimization_schedule',
    conceptName: '优化思想',
    sceneType: 'schedule-optimization',
    templateKey: 'gantt-chart',
    variableSchema: {},
    presets: [],
    actionPattern: ['intro'],
  },

  // ============================================================
  // future-concept concepts（已登记方向，暂不接入）
  // ============================================================

  fraction_equivalence: {
    conceptId: 'fraction_equivalence',
    conceptName: '分数的基本性质',
    futureConcept: true,
  },

  fraction_simplification: {
    conceptId: 'fraction_simplification',
    conceptName: '约分',
    futureConcept: true,
  },

  fraction_common_denominator: {
    conceptId: 'fraction_common_denominator',
    conceptName: '通分',
    futureConcept: true,
  },

  fraction_add_same_denominator: {
    conceptId: 'fraction_add_same_denominator',
    conceptName: '同分母分数加法',
    futureConcept: true,
  },

  fraction_subtract_same_denominator: {
    conceptId: 'fraction_subtract_same_denominator',
    conceptName: '同分母分数减法',
    futureConcept: true,
  },

  equation_balance_transform: {
    conceptId: 'equation_balance_transform',
    conceptName: '解简单方程',
    futureConcept: true,
  },

  fraction_add_different_denominator: {
    conceptId: 'fraction_add_different_denominator',
    conceptName: '异分母分数加法',
    futureConcept: true,
  },

  cube_structure: {
    conceptId: 'cube_structure',
    conceptName: '正方体的认识',
    futureConcept: true,
  },

  cuboid_cube_relationship: {
    conceptId: 'cuboid_cube_relationship',
    conceptName: '长方体和正方体的关系',
    futureConcept: true,
  },

  cuboid_volume_fill: {
    conceptId: 'cuboid_volume_fill',
    conceptName: '长方体和正方体的体积',
    futureConcept: true,
  },

  rotation_transform: {
    conceptId: 'rotation_transform',
    conceptName: '图形的旋转',
    futureConcept: true,
  },

  line_chart_analysis: {
    conceptId: 'line_chart_analysis',
    conceptName: '折线统计图的应用',
    futureConcept: true,
  },

  assumption_model: {
    conceptId: 'assumption_model',
    conceptName: '鸡兔同笼',
    futureConcept: true,
  },

  probability_fraction_model: {
    conceptId: 'probability_fraction_model',
    conceptName: '用分数表示可能性',
    futureConcept: true,
  },
};

// ============================================================
// 五年级上册 knowledgePointId -> conceptId 覆盖表
// ============================================================

export const GRADE5_VOLUME1_KP_MAP = {
  // 分数的意义和性质
  'fraction-meaning': { conceptId: 'fraction_partition', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'fraction-division': { conceptId: 'fraction_as_division', mode: CONCEPT_MODE.STANDARD_FIRST },
  'proper-improper-fraction': { conceptId: 'fraction_compare_range', mode: CONCEPT_MODE.STANDARD_FIRST },
  'fraction-basic-property': { conceptId: 'fraction_equivalence', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'fraction-reduction': { conceptId: 'fraction_simplification', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'common-denominator': { conceptId: 'fraction_common_denominator', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'fraction-decimal-conversion': { conceptId: 'fraction_decimal_conversion', mode: CONCEPT_MODE.STANDARD_FIRST },

  // 小数乘法
  'decimal-times-integer': { conceptId: 'decimal_multiplication', mode: CONCEPT_MODE.STANDARD_FIRST },
  'decimal-times-decimal': { conceptId: 'decimal_multiplication', mode: CONCEPT_MODE.STANDARD_FIRST },
  'decimal-multiplication-law': { conceptId: 'operation_laws', mode: CONCEPT_MODE.STANDARD_FIRST },
  'decimal-multiplication-application': { conceptId: 'decimal_multiplication', mode: CONCEPT_MODE.STANDARD_FIRST },

  // 位置与方向
  'position-description': { conceptId: 'coordinate_position', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'direction-and-distance': { conceptId: 'direction_distance', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'position-application': { conceptId: 'coordinate_route_application', mode: CONCEPT_MODE.CONCEPT_FIRST },

  // 可能性
  'probability-concept': { conceptId: 'probability_intuition', mode: CONCEPT_MODE.STANDARD_FIRST },
  'probability-expression': { conceptId: 'probability_fraction_model', mode: CONCEPT_MODE.FUTURE_CONCEPT },

  // 简易方程
  'algebraic-expression': { conceptId: 'algebraic_symbolization', mode: CONCEPT_MODE.STANDARD_FIRST },
  'equation-concept': { conceptId: 'equation_balance_intro', mode: CONCEPT_MODE.STANDARD_FIRST },
  'solve-simple-equation': { conceptId: 'equation_balance_transform', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'equation-application': { conceptId: 'equation_word_problem', mode: CONCEPT_MODE.STANDARD_FIRST },

  // 多边形的面积
  'parallelogram-area': { conceptId: 'parallelogram_area_derivation', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'triangle-area': { conceptId: 'triangle_area_derivation', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'trapezoid-area': { conceptId: 'trapezoid_area_derivation', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'polygon-area-application': { conceptId: 'composite_area_decomposition', mode: CONCEPT_MODE.CONCEPT_FIRST },

  // 数学广角
  'set-concept': { conceptId: 'set_venn_intro', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'chicken-rabbit-problem': { conceptId: 'assumption_model', mode: CONCEPT_MODE.FUTURE_CONCEPT },
};

// ============================================================
// 五年级下册 knowledgePointId -> conceptId 覆盖表
// ============================================================

export const GRADE5_VOLUME2_KP_MAP = {
  // 观察物体
  'viewing-front-side': { conceptId: 'solid_view_projection', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'viewing-three-view': { conceptId: 'solid_view_projection', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'viewing-application': { conceptId: 'solid_view_projection', mode: CONCEPT_MODE.CONCEPT_FIRST },

  // 因数与倍数
  'factor-multiple-concept': { conceptId: 'factor_multiple_relation', mode: CONCEPT_MODE.STANDARD_FIRST },
  'finding-factors': { conceptId: 'factor_enumeration', mode: CONCEPT_MODE.STANDARD_FIRST },
  'prime-composite': { conceptId: 'prime_composite_classification', mode: CONCEPT_MODE.STANDARD_FIRST },
  'factor-properties': { conceptId: 'factor_multiple_relation', mode: CONCEPT_MODE.STANDARD_FIRST },

  // 长方体和正方体
  'cuboid-features': { conceptId: 'cuboid_structure', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'cube-features': { conceptId: 'cube_structure', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'cuboid-cube-relationship': { conceptId: 'cuboid_cube_relationship', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'cuboid-cube-surface-area': { conceptId: 'cuboid_surface_area', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'cuboid-cube-volume': { conceptId: 'cuboid_volume_fill', mode: CONCEPT_MODE.FUTURE_CONCEPT },

  // 分数的加法和减法
  'same-denominator-add': { conceptId: 'fraction_add_same_denominator', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'same-denominator-subtract': { conceptId: 'fraction_subtract_same_denominator', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'different-denominator-add': { conceptId: 'fraction_add_different_denominator', mode: CONCEPT_MODE.FUTURE_CONCEPT },
  'mixed-number-operations': { conceptId: 'mixed_number_operations', mode: CONCEPT_MODE.STANDARD_FIRST },

  // 图形的运动
  'axial-symmetry': { conceptId: 'axial_symmetry', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'rotation': { conceptId: 'rotation_transform', mode: CONCEPT_MODE.FUTURE_CONCEPT },

  // 折线统计图
  'line-chart-reading': { conceptId: 'line_chart_reading', mode: CONCEPT_MODE.CONCEPT_FIRST },
  'line-chart-application': { conceptId: 'line_chart_analysis', mode: CONCEPT_MODE.FUTURE_CONCEPT },

  // 数学广角
  'defective-product-logic': { conceptId: 'weighing_logic', mode: CONCEPT_MODE.STANDARD_FIRST },
  'optimization-thinking': { conceptId: 'optimization_schedule', mode: CONCEPT_MODE.STANDARD_FIRST },
};

// ============================================================
// 辅助函数
// ============================================================

/**
 * 根据 knowledgePointId 获取 concept 信息
 * @param {string} knowledgePointId
 * @param {string} volume - 'volume1' | 'volume2'
 * @returns {object|null}
 */
export function getConceptByKnowledgePoint(knowledgePointId, volume = 'volume1') {
  const map = volume === 'volume2' ? GRADE5_VOLUME2_KP_MAP : GRADE5_VOLUME1_KP_MAP;
  const entry = map[knowledgePointId];
  if (!entry) return null;

  const concept = MATH_CONCEPT_REGISTRY[entry.conceptId];
  if (!concept) return null;

  return {
    ...concept,
    mode: entry.mode,
    knowledgePointId,
  };
}

/**
 * 检查是否为 concept-first 模式
 * @param {string} knowledgePointId
 * @param {string} volume
 * @returns {boolean}
 */
export function isConceptFirst(knowledgePointId, volume = 'volume1') {
  const conceptInfo = getConceptByKnowledgePoint(knowledgePointId, volume);
  return conceptInfo && conceptInfo.mode === CONCEPT_MODE.CONCEPT_FIRST;
}

/**
 * 获取所有 concept-first 的 knowledgePointIds
 * @param {string} volume
 * @returns {string[]}
 */
export function getConceptFirstKnowledgePoints(volume = 'volume1') {
  const map = volume === 'volume2' ? GRADE5_VOLUME2_KP_MAP : GRADE5_VOLUME1_KP_MAP;
  return Object.entries(map)
    .filter(([_, entry]) => entry.mode === CONCEPT_MODE.CONCEPT_FIRST)
    .map(([kpId, _]) => kpId);
}