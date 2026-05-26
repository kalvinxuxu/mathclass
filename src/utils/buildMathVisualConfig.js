/**
 * buildMathVisualConfig
 * 职责边界：
 * - 根据 knowledgePointId 查 concept
 * - 校验参数是否落在 concept schema 内
 * - 生成当前 lesson 可消费的 interaction、visual、actions
 *
 * 它不负责：
 * - 猜知识点
 * - 渲染图形
 * - 修改 DOM
 */

import {
  MATH_CONCEPT_REGISTRY,
  getConceptByKnowledgePoint,
  isConceptFirst,
  CONCEPT_MODE,
} from '../config/mathConceptRegistry.js';

/**
 * 构建数学视觉配置
 * @param {string} knowledgePointId - 知识点ID
 * @param {object} options - 配置选项
 * @param {string} options.volume - 'volume1' | 'volume2'
 * @param {object} options.context - 题目上下文（可选）
 * @param {object} options.params - 参数覆盖（可选）
 * @returns {object} lesson 可直接消费的 interaction/visual/actions
 */
export function buildMathVisualConfig(knowledgePointId, options = {}) {
  const { volume = 'volume1', context = {}, params = {} } = options;

  // 获取 concept 信息
  const conceptInfo = getConceptByKnowledgePoint(knowledgePointId, volume);

  // 如果没有找到 concept 或不是 concept-first 模式，返回空
  if (!conceptInfo) {
    return null;
  }

  // 只对 concept-first 模式生成约束配置
  if (conceptInfo.mode !== CONCEPT_MODE.CONCEPT_FIRST) {
    return null;
  }

  const concept = MATH_CONCEPT_REGISTRY[conceptInfo.conceptId];
  if (!concept) {
    return null;
  }

  // 合并参数：默认参数 + 上下文参数 + 传入参数
  let resolvedParams = resolveParams(concept.variableSchema, params, context);

  // 验证参数
  const validationResult = validateParams(concept.variableSchema, resolvedParams);
  if (!validationResult.valid) {
    console.warn(`[buildMathVisualConfig] 参数校验失败 for ${knowledgePointId}:`, validationResult.errors);
    // 使用默认参数
    resolvedParams = getDefaultParams(concept.variableSchema);
  }

  // 生成 interaction 配置
  const interaction = buildInteraction(concept, resolvedParams, context);

  // 生成 visual 配置
  const visual = buildVisual(concept, resolvedParams);

  // 生成 actions 配置
  const actions = buildActions(concept.actionPattern, resolvedParams);

  return {
    interaction,
    visual,
    actions,
    metadata: {
      conceptId: concept.conceptId,
      conceptName: concept.conceptName,
      sceneType: concept.sceneType,
      templateKey: concept.templateKey,
      mode: conceptInfo.mode,
      knowledgePointId,
    },
  };
}

/**
 * 解析并合并参数
 */
function resolveParams(variableSchema, params, context) {
  const resolved = {};

  for (const [key, schema] of Object.entries(variableSchema)) {
    // 优先级：传入参数 > 上下文参数 > 默认值
    if (params[key] !== undefined) {
      resolved[key] = params[key];
    } else if (context[key] !== undefined) {
      resolved[key] = context[key];
    } else if (schema.default !== undefined) {
      resolved[key] = schema.default;
    }
  }

  return resolved;
}

/**
 * 获取默认参数
 */
function getDefaultParams(variableSchema) {
  const defaults = {};
  for (const [key, schema] of Object.entries(variableSchema)) {
    if (schema.default !== undefined) {
      defaults[key] = schema.default;
    }
  }
  return defaults;
}

/**
 * 校验参数是否符合 schema
 */
function validateParams(variableSchema, params) {
  const errors = [];

  for (const [key, value] of Object.entries(params)) {
    const schema = variableSchema[key];
    if (!schema) {
      errors.push(`未知参数: ${key}`);
      continue;
    }

    // 类型校验
    switch (schema.kind) {
      case 'integer':
      case 'number':
        if (typeof value !== 'number') {
          errors.push(`参数 ${key} 应为数字，实际为 ${typeof value}`);
        } else {
          if (schema.min !== undefined && value < schema.min) {
            errors.push(`参数 ${key} 不能小于 ${schema.min}`);
          }
          if (schema.max !== undefined && value > schema.max) {
            errors.push(`参数 ${key} 不能大于 ${schema.max}`);
          }
        }
        break;

      case 'boolean':
        if (typeof value !== 'boolean') {
          errors.push(`参数 ${key} 应为布尔值`);
        }
        break;

      case 'string':
        if (typeof value !== 'string') {
          errors.push(`参数 ${key} 应为字符串`);
        }
        break;

      case 'enum':
        if (!schema.values.includes(value)) {
          errors.push(`参数 ${key} 应为 [${schema.values.join(', ')}] 之一`);
        }
        break;

      case 'array':
        if (!Array.isArray(value)) {
          errors.push(`参数 ${key} 应为数组`);
        }
        break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 构建 interaction 配置
 */
function buildInteraction(concept, params, context) {
  const baseInteraction = {
    kind: concept.templateKey,
    templateKey: concept.templateKey,
    templateOptions: [concept.templateKey],
    conceptAction: concept.actionPattern[0] || 'intro',
    prompt: `请演示${concept.conceptName}`,
    hint: `提示：${concept.conceptName}`,
    label: concept.conceptName,
  };

  // 根据不同 concept 类型添加特定配置
  switch (concept.conceptId) {
    case 'fraction_partition':
      return {
        ...baseInteraction,
        templateOptions: ['fraction-bar', 'general-board'],
        prompt: `请演示分数 ${params.numerator}/${params.denominator} 的意义`,
        hint: `将整体分成 ${params.denominator} 份，涂色 ${params.numerator} 份`,
      };

    case 'coordinate_position':
      return {
        ...baseInteraction,
        templateOptions: ['grid-coordinate', 'general-board'],
        prompt: `请标记位置 (${params.highlightX}, ${params.highlightY})`,
        hint: `在 ${params.columns}×${params.rows} 的网格中找到交叉点`,
      };

    case 'direction_distance':
      return {
        ...baseInteraction,
        templateOptions: ['compass-navigation', 'general-board'],
        prompt: `请演示从原点向 ${params.angle}° 方向移动 ${params.distance} 单位`,
        hint: '使用量角器确定方向，尺子确定距离',
      };

    case 'parallelogram_area_derivation':
    case 'triangle_area_derivation':
    case 'trapezoid_area_derivation':
      return {
        ...baseInteraction,
        templateOptions: ['area-split', 'general-board'],
        prompt: `请演示底${params.base}高${params.height}的面积公式推导`,
        hint: '通过割补法将图形转化为已学过的平行四边形',
      };

    case 'solid_view_projection':
      return {
        ...baseInteraction,
        templateOptions: ['three-view-block', 'general-board'],
        prompt: `请展示从${params.showFront ? '正面' : ''}${params.showSide ? '侧面' : ''}${params.showTop ? '上面' : ''}观察的结果`,
        hint: '注意遮挡关系，用虚线表示看不见的边',
      };

    case 'cuboid_structure':
      return {
        ...baseInteraction,
        templateOptions: ['general-board'],
        prompt: `请展示长${params.length}宽${params.width}高${params.height}的长方体`,
        hint: '数一数面、棱、顶点的数量',
      };

    case 'cuboid_surface_area':
      return {
        ...baseInteraction,
        templateOptions: ['net-diagram', 'general-board'],
        prompt: `请演示长${params.length}宽${params.width}高${params.height}的表面积计算`,
        hint: '展开图有助于理解每个面的面积',
      };

    case 'axial_symmetry':
      return {
        ...baseInteraction,
        templateOptions: ['symmetry-axis', 'general-board'],
        prompt: `请演示${params.shapeType}的对称轴`,
        hint: '找到使图形沿轴折叠后完全重合的线',
      };

    case 'line_chart_reading':
      return {
        ...baseInteraction,
        templateOptions: ['line-chart', 'general-board'],
        prompt: `请绘制折线统计图并标出趋势`,
        hint: '观察数据的变化趋势，注意最高点和最低点',
      };

    case 'coordinate_route_application':
      return {
        ...baseInteraction,
        templateOptions: ['route-planning', 'general-board'],
        prompt: `请演示路线规划与位置描述`,
        hint: '注意方向和距离的准确描述',
      };

    default:
      return baseInteraction;
  }
}

/**
 * 构建 visual 配置
 */
function buildVisual(concept, params) {
  return {
    domain: 'math',
    sceneType: concept.sceneType,
    params: { ...params },
    annotations: {},
    steps: [],
  };
}

/**
 * 构建 actions 配置
 */
function buildActions(actionPattern, params) {
  return actionPattern.map((action, index) => ({
    step: index + 1,
    action,
    params: extractRelevantParams(action, params),
  }));
}

/**
 * 从完整参数中提取当前 action 相关的参数
 */
function extractRelevantParams(action, params) {
  // 根据 action 类型提取相关参数
  switch (action) {
    case 'intro':
      return { type: 'show' };
    case 'partition':
    case 'decompose':
      return { type: 'split' };
    case 'highlight-result':
    case 'mark-point':
    case 'label-coordinate':
      return { type: 'highlight' };
    case 'draw-angle':
    case 'draw-axis':
      return { type: 'draw' };
    case 'transform-to-rectangle':
    case 'form-parallelogram':
      return { type: 'transform' };
    case 'duplicate-triangle':
    case 'duplicate-trapezoid':
      return { type: 'duplicate' };
    case 'show-front':
    case 'show-side':
    case 'show-top':
      return { type: 'view', direction: action.replace('show-', '') };
    case 'highlight-face':
    case 'highlight-edge':
    case 'highlight-vertex':
      return { type: 'highlight', element: action.replace('highlight-', '') };
    case 'unfold-net':
      return { type: 'unfold' };
    case 'plot-points':
    case 'connect-line':
      return { type: 'draw' };
    case 'highlight-trend':
      return { type: 'highlight', element: 'trend' };
    default:
      return { type: action };
  }
}

/**
 * 获取某个 concept 的默认 visual 配置（用于预览）
 * @param {string} conceptId
 * @returns {object|null}
 */
export function getDefaultVisualConfig(conceptId) {
  const concept = MATH_CONCEPT_REGISTRY[conceptId];
  if (!concept) return null;

  const defaultParams = getDefaultParams(concept.variableSchema);

  return {
    domain: 'math',
    sceneType: concept.sceneType,
    params: defaultParams,
    templateKey: concept.templateKey,
  };
}

/**
 * 检查某个 concept 是否存在
 * @param {string} conceptId
 * @returns {boolean}
 */
export function conceptExists(conceptId) {
  return !!MATH_CONCEPT_REGISTRY[conceptId];
}

/**
 * 获取所有 concept-first concepts 的列表
 * @returns {array}
 */
export function getAllConceptFirstConcepts() {
  return Object.values(MATH_CONCEPT_REGISTRY).filter(
    (concept) => !concept.futureConcept && Object.keys(concept.variableSchema).length > 0
  );
}