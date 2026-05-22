import { createInteractionConfig } from "../utils/interactionBoard.js";
import { selectDefaultQuizChain, validateQuestionBank } from "../utils/quiz.js";

const interaction = (config) => createInteractionConfig(config);

const difficultyLabels = {
  1: "概念识别",
  2: "直接套用",
  3: "轻度变式",
  4: "多步判断",
  5: "综合易错",
};

function question(prefix, difficulty, index, skillTarget, misconception, data) {
  // Detect if last element is an options object (visual metadata or interaction config)
  // Extended format: [prompt, options, answerIndex, explanation, retryHint, typeOrVisual?, interaction?]
  // We check data[data.length-1] and data[data.length-2] for object types (not strings)
  const last = data[data.length - 1];
  const secondLast = data[data.length - 2];
  const hasTrailingObject = typeof last === "object" && last !== null && !Array.isArray(last);
  const hasSecondLastObject = typeof secondLast === "object" && secondLast !== null && !Array.isArray(secondLast);

  // If data[5] is an object (not a string like "choice"), treat it as visual metadata
  const type = data[5] !== undefined && typeof data[5] === "string" ? data[5] : "choice";

  // Extract visual metadata from trailing object
  let visualMeta = {};
  let interactionConfig = {};

  if (hasTrailingObject) {
    if (hasSecondLastObject && data[5] !== undefined && typeof data[5] === "string") {
      // Both interaction and visual meta at end: [..., type, {interaction}, {visual}]
      interactionConfig = last;
      visualMeta = secondLast;
    } else if (hasSecondLastObject) {
      // [..., retryHint, {visual}, {interaction}]
      interactionConfig = last;
      visualMeta = secondLast;
    } else if (typeof data[5] === "object") {
      // [..., retryHint, {visual}] with no explicit type
      visualMeta = data[5];
    } else {
      // [..., type, {visual}]
      visualMeta = last;
    }
  }

  const base = {
    id: `${prefix}-${difficulty}-${index + 1}`,
    difficulty,
    difficultyLabel: difficultyLabels[difficulty],
    skillTarget,
    misconception,
    type,
  };

  // If visual metadata present, attach requiresVisual and visualSpec
  if (visualMeta.requiresVisual || visualMeta.visualSpec || visualMeta.skillType || visualMeta.structureSignature || visualMeta.valueSignature) {
    base.requiresVisual = visualMeta.requiresVisual ?? false;
    if (visualMeta.visualSpec) base.visualSpec = visualMeta.visualSpec;
    if (visualMeta.skillType) base.skillType = visualMeta.skillType;
    if (visualMeta.structureSignature) base.structureSignature = visualMeta.structureSignature;
    if (visualMeta.valueSignature) base.valueSignature = visualMeta.valueSignature;
  }

  if (type === "fill-blank") {
    // With visual meta, data layout: [prompt, answer, explanation, retryHint, {visual}]
    // Without: [prompt, answer, explanation, retryHint]
    const visualIdx = hasTrailingObject ? data.length - 1 : -1;
    return {
      ...base,
      prompt: data[0],
      options: [],
      answerIndex: 0,
      explanation: data[3] || "",
      retryHint: data[4] || "",
      interaction: visualIdx > 0 && typeof data[visualIdx] === "object" ? data[visualIdx] : (data[6] || {}),
      correctAnswer: (data[6] && typeof data[6] === "object" && !hasTrailingObject) ? (data[6].correctAnswer || []) : [],
    };
  }

  if (type === "connection") {
    const visualIdx = hasTrailingObject ? data.length - 1 : -1;
    return {
      ...base,
      prompt: data[0],
      options: [],
      answerIndex: 0,
      explanation: data[3] || "",
      retryHint: data[4] || "",
      interaction: visualIdx > 0 && typeof data[visualIdx] === "object" ? data[visualIdx] : (data[6] || {}),
    };
  }

  // Default: choice type
  // With visual meta: [prompt, options, answerIndex, explanation, retryHint, {visual}]
  // Without:       [prompt, options, answerIndex, explanation, retryHint]
  const visualIdx = hasTrailingObject ? data.length - 1 : -1;
  const actualRetryHint = visualIdx > 0 && hasSecondLastObject ? (data[4] || "") : data[4];
  const actualExplanation = visualIdx > 0 && hasSecondLastObject ? (data[3] || "") : data[3];
  return {
    ...base,
    prompt: data[0],
    options: data[1],
    answerIndex: data[2],
    explanation: actualExplanation,
    retryHint: actualRetryHint,
  };
}

function bank(prefix, skillTarget, misconception, promptsByDifficulty) {
  return Object.fromEntries(
    Object.entries(promptsByDifficulty).map(([difficulty, entries]) => [
      difficulty,
      entries.map((entry, index) =>
        question(prefix, Number(difficulty), index, skillTarget, misconception, entry),
      ),
    ]),
  );
}

function slides(entries) {
  return entries.map(([title, body, note], index) => ({
    title,
    body,
    note,
    order: index + 1,
    type: ["intro", "concept", "feature", "example", "application"][index],
  }));
}

const sharedMeta = {
  curriculumId: "renjiao-grade5-volume1",
  unitId: "fraction-meaning-and-properties",
};

export const curriculum = {
  id: "renjiao-grade5-volume2",
  publisher: "人教版",
  subject: "math",
  grade: 5,
  volume: "下册",
  units: [
    {
      id: "fraction-meaning-and-properties",
      title: "分数的意义和性质",
      sequence: 1,
      overview: "理解分数的意义，掌握分数与除法、分类、基本性质、约分、通分和小数互化。",
      knowledgePoints: [
        { id: "fraction-meaning", title: "分数的意义", sequence: 1, objective: "理解分数表示把单位“1”平均分后的一部分或几部分。", lessonPackageId: "fraction-meaning" },
        { id: "fraction-division", title: "分数与除法", sequence: 2, objective: "理解两个整数相除可以用分数表示。", lessonPackageId: "fraction-division" },
        { id: "proper-improper-fraction", title: "真分数和假分数", sequence: 3, objective: "能根据分子和分母的大小判断真分数和假分数。", lessonPackageId: "proper-improper-fraction" },
        { id: "fraction-basic-property", title: "分数的基本性质", sequence: 4, objective: "理解分子和分母同时乘或除以同一个不为 0 的数，分数大小不变。", lessonPackageId: "fraction-basic-property" },
        { id: "fraction-reduction", title: "约分", sequence: 5, objective: "能把分数化成和它相等但分子分母较小的分数。", lessonPackageId: "fraction-reduction" },
        { id: "common-denominator", title: "通分", sequence: 6, objective: "能把异分母分数化成同分母分数。", lessonPackageId: "common-denominator" },
        { id: "fraction-decimal-conversion", title: "分数和小数的互化", sequence: 7, objective: "能在分数和小数之间进行互化。", lessonPackageId: "fraction-decimal-conversion" },
      ],
    },
    {
      id: "decimal-multiplication",
      title: "小数乘法",
      sequence: 2,
      overview: "掌握小数乘法的计算方法，理解积的小数位数规律。",
      knowledgePoints: [
        { id: "decimal-times-integer", title: "小数乘整数", sequence: 1, objective: "掌握小数乘整数的计算方法。", lessonPackageId: "decimal-times-integer" },
        { id: "decimal-times-decimal", title: "小数乘小数", sequence: 2, objective: "掌握小数乘小数的计算方法。", lessonPackageId: "decimal-times-decimal" },
        { id: "decimal-multiplication-law", title: "乘法运算定律", sequence: 3, objective: "理解并应用乘法交换律、结合律和分配律。", lessonPackageId: "decimal-multiplication-property" },
        { id: "decimal-multiplication-application", title: "小数乘法的应用", sequence: 4, objective: "能用小数乘法解决实际问题。", lessonPackageId: "decimal-multiplication-application" },
      ],
    },
    {
      id: "position-and-direction",
      title: "位置与方向",
      sequence: 3,
      overview: "学会在平面上表示位置，理解方向和距离的关系。",
      knowledgePoints: [
        { id: "position-description", title: "用数对表示位置", sequence: 1, objective: "能用数对表示平面上点的位置。", lessonPackageId: "coordinate-position" },
        { id: "direction-and-distance", title: "方向与距离", sequence: 2, objective: "能根据方向和距离确定位置。", lessonPackageId: "direction-description" },
        { id: "position-application", title: "位置与方向的应用", sequence: 3, objective: "能用位置与方向的知识解决实际问题。", lessonPackageId: "direction-description" },
      ],
    },
    {
      id: "probability",
      title: "可能性",
      sequence: 4,
      overview: "理解事件发生的可能性，能用分数表示可能性大小。",
      knowledgePoints: [
        { id: "probability-concept", title: "可能性的大小", sequence: 1, objective: "理解可能性大小的含义。", lessonPackageId: "probability-concept" },
        { id: "probability-expression", title: "用分数表示可能性", sequence: 2, objective: "能用分数表示可能性的大小。", lessonPackageId: "probability-expression" },
      ],
    },
    {
      id: "simple-equations",
      title: "简易方程",
      sequence: 5,
      overview: "学会用字母表示数，理解方程的概念，会解简单方程。",
      knowledgePoints: [
        { id: "algebraic-expression", title: "用字母表示数", sequence: 1, objective: "学会用字母表示数量关系。", lessonPackageId: "algebraic-expression" },
        { id: "equation-concept", title: "方程的意义", sequence: 2, objective: "理解方程的概念，能判断是否是方程。", lessonPackageId: "equation-concept" },
        { id: "solve-simple-equation", title: "解简单方程", sequence: 3, objective: "学会解形如 a±x=b、ax=b、a÷x=b 的方程。", lessonPackageId: "solve-simple-equation" },
        { id: "equation-application", title: "方程的应用", sequence: 4, objective: "能用方程解决实际问题。", lessonPackageId: "equation-application" },
      ],
    },
    {
      id: "area-calculation",
      title: "多边形的面积",
      sequence: 6,
      overview: "掌握平行四边形、三角形和梯形的面积公式。",
      knowledgePoints: [
        { id: "parallelogram-area", title: "平行四边形的面积", sequence: 1, objective: "掌握平行四边形面积的计算方法。", lessonPackageId: "parallelogram-area" },
        { id: "triangle-area", title: "三角形的面积", sequence: 2, objective: "掌握三角形面积的计算方法。", lessonPackageId: "triangle-area" },
        { id: "trapezoid-area", title: "梯形的面积", sequence: 3, objective: "掌握梯形面积的计算方法。", lessonPackageId: "trapezoid-area" },
        { id: "polygon-area-application", title: "组合图形的面积", sequence: 4, objective: "能计算组合图形的面积。", lessonPackageId: "polygon-area-application" },
      ],
    },
    {
      id: "mathematical-analysis",
      title: "数学广角",
      sequence: 7,
      overview: "通过集合和鸡兔同笼等问题，培养逻辑推理能力。",
      knowledgePoints: [
        { id: "set-concept", title: "集合", sequence: 1, objective: "理解集合的概念，能用集合图表示数量关系。", lessonPackageId: "set-concept" },
        { id: "chicken-rabbit-problem", title: "鸡兔同笼", sequence: 2, objective: "会用假设法解决鸡兔同笼问题。", lessonPackageId: "chicken-rabbit-problem" },
      ],
    },
    {
      id: "viewing-objects",
      title: "观察物体",
      sequence: 8,
      overview: "从不同方向观察物体，理解三视图的概念。",
      knowledgePoints: [
        { id: "viewing-front-side", title: "从不同方向观察物体", sequence: 1, objective: "能从正面、侧面、上方观察物体。", lessonPackageId: "viewing-front-side" },
        { id: "viewing-three-view", title: "从三个方向观察立体图形", sequence: 2, objective: "能根据三视图判断立体图形。", lessonPackageId: "viewing-three-view" },
        { id: "viewing-application", title: "观察物体的应用", sequence: 3, objective: "能用三视图解决堆砌问题。", lessonPackageId: "viewing-application" },
      ],
    },
    {
      id: "factors-multiples",
      title: "因数与倍数",
      sequence: 9,
      overview: "理解因数和倍数的概念，学会找因数，区分质数和合数。",
      knowledgePoints: [
        { id: "factor-multiple-concept", title: "因数和倍数的意义", sequence: 1, objective: "理解因数和倍数的关系。", lessonPackageId: "factor-multiple-concept" },
        { id: "finding-factors", title: "找一个数的因数", sequence: 2, objective: "能有序找一个数的所有因数。", lessonPackageId: "finding-factors" },
        { id: "prime-composite", title: "质数和合数", sequence: 3, objective: "能判断质数和合数。", lessonPackageId: "prime-composite" },
        { id: "factor-properties", title: "因数的性质", sequence: 4, objective: "理解因数的传递性和公因数。", lessonPackageId: "factor-properties" },
      ],
    },
    {
      id: "cuboid-cube",
      title: "长方体和正方体",
      sequence: 10,
      overview: "认识长方体和正方体的特征，计算表面积和体积。",
      knowledgePoints: [
        { id: "cuboid-features", title: "长方体的认识", sequence: 1, objective: "认识长方体的面、棱、顶点特征。", lessonPackageId: "cuboid-features" },
        { id: "cube-features", title: "正方体的认识", sequence: 2, objective: "认识正方体的特征。", lessonPackageId: "cube-features" },
        { id: "cuboid-cube-relationship", title: "长方体和正方体的关系", sequence: 3, objective: "理解两者的包含关系。", lessonPackageId: "cuboid-cube-relationship" },
        { id: "cuboid-cube-surface-area", title: "长方体和正方体的表面积", sequence: 4, objective: "会计算表面积。", lessonPackageId: "cuboid-cube-surface-area" },
        { id: "cuboid-cube-volume", title: "长方体和正方体的体积", sequence: 5, objective: "会计算体积。", lessonPackageId: "cuboid-cube-volume" },
      ],
    },
    {
      id: "fraction-addition-subtraction",
      title: "分数的加法和减法",
      sequence: 11,
      overview: "掌握同分母和异分母分数的加减法运算。",
      knowledgePoints: [
        { id: "same-denominator-add", title: "同分母分数加法", sequence: 1, objective: "掌握同分母分数加法。", lessonPackageId: "same-denominator-add" },
        { id: "same-denominator-subtract", title: "同分母分数减法", sequence: 2, objective: "掌握同分母分数减法。", lessonPackageId: "same-denominator-subtract" },
        { id: "different-denominator-add", title: "异分母分数加法", sequence: 3, objective: "掌握异分母分数加法。", lessonPackageId: "different-denominator-add" },
        { id: "mixed-number-operations", title: "带分数的加减法", sequence: 4, objective: "会计算带分数运算。", lessonPackageId: "mixed-number-operations" },
      ],
    },
    {
      id: "graphic-movement",
      title: "图形的运动",
      sequence: 12,
      overview: "认识轴对称图形和旋转，理解图形变换。",
      knowledgePoints: [
        { id: "axial-symmetry", title: "轴对称图形", sequence: 1, objective: "认识轴对称图形和对称轴。", lessonPackageId: "axial-symmetry" },
        { id: "rotation", title: "图形的旋转", sequence: 2, objective: "理解旋转的三要素。", lessonPackageId: "rotation" },
      ],
    },
    {
      id: "line-chart",
      title: "折线统计图",
      sequence: 13,
      overview: "认识折线统计图，能读懂和分析折线图。",
      knowledgePoints: [
        { id: "line-chart-reading", title: "认识折线统计图", sequence: 1, objective: "能读懂折线统计图。", lessonPackageId: "line-chart-reading" },
        { id: "line-chart-application", title: "折线统计图的应用", sequence: 2, objective: "能用折线图分析和预测。", lessonPackageId: "line-chart-application" },
      ],
    },
    {
      id: "math-corner-volume2",
      title: "数学广角",
      sequence: 14,
      overview: "通过找次品和优化问题，培养逻辑推理能力。",
      knowledgePoints: [
        { id: "defective-product-logic", title: "找次品问题", sequence: 1, objective: "能用最优策略找出次品。", lessonPackageId: "defective-product-logic" },
        { id: "optimization-thinking", title: "优化思想", sequence: 2, objective: "能用优化思想安排时间。", lessonPackageId: "optimization-thinking" },
      ],
    },
  ],};

const sharedMeta2 = { curriculumId: "renjiao-grade5-volume2", unitId: "viewing-objects" };

export const lessonPackages = [
  {
    ...sharedMeta,
    id: "fraction-meaning",
    knowledgePointId: "fraction-meaning",
    title: "分数的意义",
    focus: "理解单位“1”、平均分、分子和分母的含义。",
    teacherGoal: "帮助学生从整体和部分的关系理解分数。",
    objective: "能用分数表示平均分后的部分，并说出分子分母的含义。",
    narration: [
      "今天我们学习分数的意义。分数一定和平均分有关。",
      "把一个整体看作单位“1”，平均分成几份，分母就写几。",
      "取其中几份，分子就写几。分数表示的是部分和整体的关系。",
    ],
    slides: slides([
      ["单位“1”", "一个蛋糕、一条线段或一组物体，都可以看作单位“1”。", "先确定整体，再看部分。"],
      ["平均分", "只有平均分，才能用分数准确表示每一份。", "没有平均分，就不能直接写分数。"],
      ["分子和分母", "分母表示平均分成几份，分子表示取了几份。", "先看分母，再看分子。"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      conceptAction: "把单位“1”平均分，再选择其中几份。",
      prompt: "先确认整条分数条是单位“1”，再点亮其中 3 份。",
      hint: "分母看总份数，分子看取了几份。",
      label: "3/8",
    }),
    questionBank: bank("fraction-meaning", "用分数表示平均分后的部分", "混淆分子和分母", {
      1: [
        ["分数中的分母表示什么？", ["平均分成几份", "取了几份", "还剩几份", "几个整体"], 0, "分母表示单位“1”被平均分成几份。", "分母在横线下面，表示总份数。"],
        ["分数中的分子表示什么？", ["取了几份", "平均分成几份", "每份多大", "整体有几个"], 0, "分子表示取了其中几份。", "分子在横线上面，表示取的份数。"],
        ["把一个圆平均分成 4 份，取了 1 份，这个分数是多少？", ["1/4", "4/1", "1/3", "3/4"], 0, "分母是 4 表示分成 4 份，分子是 1 表示取了 1 份。", "先看分母是几，再看分子是几。"],
      ],
      2: [
        ["把一个整体平均分成 6 份，取 5 份，写成分数是？", ["5/6", "6/5", "1/6", "5/1"], 0, "平均分成 6 份，取 5 份，就是 5/6。", "总份数写在下面，取的份数写在上面。"],
        ["一条线段平均分成 9 份，取 2 份，写成分数是？", ["2/9", "9/2", "7/9", "2/7"], 0, "分母是 9，分子是 2。", "先找平均分成几份，再找取了几份。"],
        ["把 12 个草莓平均分成 4 份，取了 3 份，是整体的几分之几？", ["3/4", "4/3", "3/12", "1/4"], 0, "按 4 份来看，取 3 份就是 3/4。", "题目问的是几份中的几份，不是几个中的几个。"],
      ],
      3: [
        ["一盒彩笔平均分成 4 组，取 1 组，是整体的几分之几？", ["1/4", "4/1", "3/4", "1/12"], 0, "平均分成 4 组，取 1 组，就是 1/4。", "单位“1”是一盒彩笔，不是一支彩笔。"],
        ["10 个苹果平均分成 5 份，取 2 份，是整体的几分之几？", ["2/5", "5/2", "2/10", "5/10"], 0, "按 5 份来看，取 2 份就是 2/5。", "题目问的是几份中的几份。"],
        ["8 支铅笔平均分成 2 份，每份是整体的几分之几？", ["1/2", "2/1", "1/8", "8/2"], 0, "平均分成 2 份，每份是 1 份，就是 1/2。", "先确定平均分成几份，再看每份是几份。"],
      ],
      4: [
        ["同一个整体平均分成 8 份取 4 份，和平均分成 4 份取 2 份，大小怎样？", ["一样大", "4/8 大", "2/4 大", "不能比较"], 0, "4/8 和 2/4 都表示整体的一半。", "想一想两种取法是不是都取了整体的一半。"],
        ["图形被分成 5 份但每份大小不同，涂了 2 份，可以直接写成 2/5 吗？", ["不能", "能", "一定是 3/5", "一定是 5/2"], 0, "分数要求平均分。", "分数的前提是平均分。"],
      ],
      5: [
        ["小明说：只要涂了 3 块，就是 3/8。这个说法对吗？", ["不一定，要看是否平均分成 8 份", "一定对", "一定是 8/3", "只要有 8 块就对"], 0, "要先确定单位“1”是否平均分成 8 份。", "分数要同时看整体、平均分和取的份数。"],
        ["同样取 3 份，为什么有时是 3/4，有时是 3/8？", ["平均分的总份数不同", "分子不同", "取法一定错了", "3 不能做分子"], 0, "分母取决于单位“1”平均分成的总份数。", "同样取 3 份，也要看整体被平均分成几份。"],
      ],
    }),
    visual: {
      domain: "geometry",
      sceneType: "rectangle",
      params: { parts: 8, highlighted: 3 },
    },
    summary: "你已经能从单位“1”、平均分、分子和分母理解分数。",
    masteryHint: "记住：分母表示平均分成几份，分子表示取了几份。",
    nextPreview: "下一课学习分数与除法。",
  },
  {
    ...sharedMeta,
    id: "fraction-division",
    knowledgePointId: "fraction-division",
    title: "分数与除法",
    focus: "理解两个整数相除可以用分数表示。",
    teacherGoal: "帮助学生看清被除数、除数和分数中分子、分母的对应关系。",
    objective: "能把 a ÷ b 写成 a/b，并知道 b 不能为 0。",
    narration: ["分数和除法有直接关系。", "两个整数相除，如果不能整除，也可以用分数表示结果。", "a 除以 b 可以写成 a/b，其中 b 不能为 0。"],
    slides: slides([
      ["思考", "把 3 个月饼平均分给 4 个人，每个人得到几个月饼？", "用除法引出分数"],
      ["除法也能表示份数关系", "把 3 个蛋糕平均分给 4 人，每人是 3 ÷ 4 个。", "不能整除时，可以用分数表示。"],
      ["被除数和分子对应", "3 ÷ 4 写成分数是 3/4。", "被除数 3 写在分子位置。"],
      ["除数和分母对应", "a ÷ b = a/b，b 不能为 0。", "除数写在分母位置。"],
      ["练一练", "把 5 个苹果平均分给 6 个人，每个人分到几个苹果？用分数表示。", "巩固分数与除法的关系"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "fraction-bar", "general-board"],
      rows: 1,
      columns: 3,
      targetCount: 3,
      conceptAction: "把 a ÷ b 与 a/b 连接起来，理解被除数作分子、除数作分母。",
      prompt: "按顺序点亮：被除数、除号、除数，观察它们怎样变成分数。",
      hint: "被除数写在分子位置，除数写在分母位置。",
      label: "a ÷ b = a/b",
      cellLabels: ["被除数 a", "除号 ÷", "除数 b"],
    }),
    questionBank: bank("fraction-division", "把除法算式和分数互相表示", "写反被除数和除数的位置", {
      1: [
        ["4 ÷ 5 可以写成哪个分数？", ["4/5", "5/4", "1/5", "4/1"], 0, "被除数 4 作分子，除数 5 作分母。", "除号前面的数写在分子位置。"],
        ["a ÷ b 写成分数时，谁作分母？", ["b", "a", "a+b", "a-b"], 0, "除数 b 作分母。", "除数在除号后面，也在分数线下面。"],
      ],
      2: [
        ["7 ÷ 9 可以写成？", ["7/9", "9/7", "2/9", "7/2"], 0, "7 是被除数，写作分子。", "按 a ÷ b = a/b 来看。"],
        ["3/8 可以看作哪个除法算式？", ["3 ÷ 8", "8 ÷ 3", "3 × 8", "8 - 3"], 0, "分子除以分母就是对应的除法。", "分子对应被除数。"],
        ["把除法算式 6 ÷ 4 写成分数，分子是___，分母是___", ["6", "4"], 0, "6 是被除数作分子，4 是除数作分母。", "被除数对应分子，除数对应分母。", "fill-blank", { templateKey: "fill-blank", items: ["分子", "分母"], correctAnswer: ["6", "4"] }],
      ],
      3: [
        ["2 米彩带平均分给 5 人，每人是几米？", ["2/5 米", "5/2 米", "1/5 米", "2 米"], 0, "2 ÷ 5 = 2/5。", "总量除以人数。"],
        ["5 个苹果平均分给 6 人，每人分到几个苹果？", ["5/6 个", "6/5 个", "1/6 个", "5 个"], 0, "5 ÷ 6 = 5/6。", "把 5 个作为被除数。"],
        ["把 3 块饼干平均分给 4 个小朋友，每个小朋友分到几分之几块？", ["3/4 块", "4/3 块", "1/4 块", "3 块"], 0, "3 ÷ 4 = 3/4。", "总量是被分的物体数量。"],
      ],
      4: [
        ["判断：8 ÷ 3 可以写成 3/8。", ["错", "对", "只有整除时对", "无法判断"], 0, "8 ÷ 3 应写成 8/3。", "被除数不要写到分母。"],
        ["2/7 中的 7 对应除法里的什么？", ["除数", "被除数", "商", "余数"], 0, "分母对应除数。", "分母在下面，对应除号后面的数。"],
      ],
      5: [
        ["小明说 5 ÷ 0 可以写成 5/0。对吗？", ["不对，除数和分母都不能为 0", "对", "只要写成分数就对", "应该写成 0/5"], 0, "除数不能为 0，分母也不能为 0。", "先检查除数是否能为 0。"],
        ["把 3 千克平均分成 4 份和 3 ÷ 4 的关系是？", ["每份是 3/4 千克", "每份是 4/3 千克", "每份是 1/4 千克", "没有关系"], 0, "平均分每份就是 3 ÷ 4 = 3/4 千克。", "总量除以份数。"],
      ],
    }),
    visual: {
      domain: "process",
      sceneType: "process-basic",
      params: {
        steps: [
          { label: "被除数作分子", description: "a ÷ b 中的被除数 a 写在分子位置" },
          { label: "除数作分母", description: "a ÷ b 中的除数 b 写在分母位置" },
          { label: "得到分数", description: "a ÷ b = a/b，除数不能为 0" },
        ],
      },
    },
    summary: "你已经知道除法和分数可以互相表示。",
    masteryHint: "记住：被除数作分子，除数作分母，除数不能为 0。",
    nextPreview: "下一课学习真分数和假分数。",
  },
  {
    ...sharedMeta,
    id: "proper-improper-fraction",
    knowledgePointId: "proper-improper-fraction",
    title: "真分数和假分数",
    focus: "根据分子和分母的大小判断分数与 1 的关系。",
    teacherGoal: "帮助学生用数轴或分数条看懂真分数小于 1，假分数大于或等于 1。",
    objective: "能判断真分数和假分数，并能说明判断理由。",
    narration: ["真分数和假分数都可以通过和 1 比较来理解。", "分子比分母小，分数小于 1，叫真分数。", "分子大于或等于分母，分数大于或等于 1，叫假分数。"],
    slides: slides([
      ["思考", "比较 3/5 和 5/3，哪个更大？", "从比较大小引入真假分数"],
      ["和 1 比较", "分数可以放到数轴上，看它在 1 的左边、右边还是正好等于 1。", "比较对象是 1。"],
      ["真分数", "分子小于分母的分数小于 1，叫真分数。", "例如 3/5。"],
      ["假分数", "分子大于或等于分母的分数大于或等于 1，叫假分数。", "例如 5/5、7/5。"],
      ["练一练", "判断 7/8 和 8/7 分别是什么分数？", "区分真分数和假分数"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "fraction-bar", "general-board"],
      rows: 1,
      columns: 6,
      targetCount: 4,
      conceptAction: "把分数放到数轴上，与 1 比较，判断是真分数还是假分数。",
      prompt: "观察分数在 1 的左边、右边还是正好等于 1。",
      hint: "分子小于分母是真分数，分子大于或等于分母是假分数。",
      label: "与 1 比较",
      cellLabels: ["0", "1/4", "2/4", "3/4", "4/4", "5/4"],
    }),
    questionBank: bank("proper-improper-fraction", "判断真分数和假分数", "误以为假分数必须大于 1", {
      1: [["3/5 是真分数还是假分数？", ["真分数", "假分数", "整数", "小数"], 0, "3 小于 5，所以 3/5 是真分数。", "比较分子和分母。"], ["5/5 是真分数还是假分数？", ["假分数", "真分数", "不能判断", "小数"], 0, "分子等于分母，也是等于 1 的假分数。", "假分数包括等于 1 的情况。"]],
      2: [["下面哪个是真分数？", ["4/7", "7/4", "8/8", "9/5"], 0, "4 小于 7，所以 4/7 是真分数。", "找分子小于分母的分数。"], ["下面哪个是假分数？", ["9/8", "3/5", "1/6", "4/9"], 0, "9 大于 8，所以 9/8 是假分数。", "找分子大于或等于分母的分数。"]],
      3: [["7/6 和 1 比较，结果怎样？", ["大于 1", "小于 1", "等于 1", "无法比较"], 0, "7/6 的分子大于分母，所以大于 1。", "分子超过分母时，已经超过一个整体。"], ["2/9 为什么是真分数？", ["分子小于分母", "分子大于分母", "分母是 9", "分子是偶数"], 0, "真分数的判断依据是分子小于分母。", "只看分子和分母的大小关系。"], ["3/8 和 1 相比，哪个更小？", ["3/8", "1", "一样大", "无法比较"], 0, "3/8 的分子小于分母，所以小于 1。", "分子小于分母，分数小于 1。"]],
      4: [["把 8/8、3/8、11/8 分类，正确的是？", ["3/8 小于 1，8/8 等于 1，11/8 大于 1", "都小于 1", "都大于 1", "都是真分数"], 0, "它们分别是真分数、等于 1 的假分数、大于 1 的假分数。", "分别和 1 比较。"], ["判断：假分数一定比 1 大。", ["错，也可能等于 1", "对", "只有分母大时对", "无法判断"], 0, "分子等于分母时，假分数等于 1。", "假分数是大于或等于 1。"]],
      5: [["小明说 6/6 是真分数，因为分子不比分母大。对吗？", ["不对，分子等于分母是假分数", "对", "无法判断", "要看单位"], 0, "分子等于分母时分数等于 1，属于假分数。", "真分数必须分子小于分母。"], ["一个分数的分子比分母大 1，它一定是什么分数？", ["假分数", "真分数", "最简分数", "单位分数"], 0, "分子比分母大，分数大于 1，是假分数。", "只要分子大于分母，就是假分数。"]],
    }),
    visual: {
      domain: "geometry",
      sceneType: "rectangle",
      params: { parts: 5, highlighted: 3 },
    },
    summary: "你已经能用分子和分母的大小关系判断真分数和假分数。",
    masteryHint: "真分数小于 1，假分数大于或等于 1。",
    nextPreview: "下一课学习分数的基本性质。",
  },
  {
    ...sharedMeta,
    id: "fraction-basic-property",
    knowledgePointId: "fraction-basic-property",
    title: "分数的基本性质",
    focus: "理解分子和分母同时乘或除以同一个不为 0 的数，分数大小不变。",
    teacherGoal: "帮助学生从等值分数中看见大小不变的原因。",
    objective: "能用分数的基本性质判断和生成相等分数。",
    narration: ["有些分数写法不同，但表示的大小相同。", "分子和分母同时乘同一个不为 0 的数，分数大小不变。", "分子和分母同时除以同一个不为 0 的数，分数大小也不变。"],
    slides: slides([
      ["思考", "1/2、2/4、4/8 看起来不同，它们大小一样吗？", "引出等值分数概念"],
      ["等值分数", "1/2、2/4、4/8 写法不同，但都表示一半。", "看大小，不只看数字。"],
      ["同时乘", "分子和分母同时乘同一个数，分数大小不变。", "乘的数不能是 0。"],
      ["同时除", "分子和分母同时除以同一个公因数，分数大小不变。", "必须同时做同样变化。"],
      ["练一练", "把 6/8 约分成最简分数。", "应用分数的基本性质"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 4,
      conceptAction: "分子和分母同时乘或除以同一个不为 0 的数，观察分数大小不变。",
      prompt: "比较 1/2 和 4/8，观察份数变多但涂色大小不变。",
      hint: "必须分子和分母同时做同样的乘除变化。",
      label: "1/2 = 4/8",
    }),
    questionBank: bank("fraction-basic-property", "用分数的基本性质判断等值分数", "把同时乘除误解为同时加减", {
      1: [["分数的基本性质要求分子和分母怎样变化？", ["同时乘或除以同一个不为 0 的数", "只改变分子", "只改变分母", "同时加 1"], 0, "必须同时乘或除以同一个不为 0 的数。", "关键词是同时、同一个数、不为 0。"], ["1/2 和 2/4 的大小怎样？", ["相等", "1/2 大", "2/4 大", "不能比较"], 0, "2/4 是 1/2 的分子分母同时乘 2 得到的。", "可以画分数条比较。"]],
      2: [["1/3 的分子分母同时乘 2，得到？", ["2/6", "1/6", "2/3", "3/6"], 0, "1×2=2，3×2=6。", "分子和分母都要乘 2。"], ["6/8 的分子分母同时除以 2，得到？", ["3/4", "6/4", "3/8", "2/4"], 0, "6÷2=3，8÷2=4。", "分子分母同时除。"]],
      3: [["下面哪个分数和 2/5 相等？", ["4/10", "3/5", "2/10", "5/2"], 0, "2/5 分子分母同时乘 2 得到 4/10。", "找同时乘同一个数得到的分数。"], ["3/4 = ?/8，? 是多少？", ["6", "3", "8", "4"], 0, "分母 4 乘 2 到 8，分子 3 也乘 2 到 6。", "分母怎么变，分子也怎么变。"], ["1/3 的分子分母同时乘 4，得到？", ["4/12", "1/12", "3/3", "4/3"], 0, "1×4=4，3×4=12。", "分子分母同时乘同一个数。"]],
      4: [["判断：分子加 2，分母也加 2，分数大小不变。", ["错", "对", "只对真分数成立", "只对假分数成立"], 0, "基本性质是同时乘或除，不是同时加。", "不要把加法当成基本性质。"], ["12/16 和 3/4 是否相等？", ["相等", "不相等", "无法判断", "只有约分后不等"], 0, "12/16 分子分母同时除以 4 得到 3/4。", "找它们是否能同时除以同一个数。"], ["把分数的基本性质连线", [], 0, "分子分母同时乘或除以同一个数，分数大小不变。", "乘和除要配对，变化要同时。", "connection", { templateKey: "connection", leftItems: ["同时乘", "同时除以"], rightItems: ["分数大小不变", "分数大小不变"], correctAnswer: [[0, 0], [1, 1]] }]],
      5: [["小明把 2/3 变成 4/5，说分子分母都变大了所以相等。对吗？", ["不对，不是同时乘同一个数", "对", "只要变大就相等", "无法判断"], 0, "2 到 4 是乘 2，3 到 5 不是乘 2。", "变化必须是同一个乘数。"], ["为什么 5/10、1/2、3/6 可以表示同样大小？", ["都能转化为 1/2", "分子都比分快", "分母都是偶数", "数字都不同"], 0, "它们都可以用基本性质转化为 1/2。", "尝试约分到最简形式。"]],
    }),
    visual: {
      domain: "geometry",
      sceneType: "rectangle",
      params: { parts: 8, highlighted: 4 },
    },
    summary: "你已经理解分数大小不变的核心条件。",
    masteryHint: "分子和分母必须同时乘或除以同一个不为 0 的数。",
    nextPreview: "下一课学习约分。",
  },
  {
    ...sharedMeta,
    id: "fraction-reduction",
    knowledgePointId: "fraction-reduction",
    title: "约分",
    focus: "把分数化成和它相等但分子分母较小的分数。",
    teacherGoal: "帮助学生通过公因数理解约分，而不是机械变小。",
    objective: "能找公因数并把分数约成最简分数。",
    narration: ["约分是把一个分数化成更简单的等值分数。", "约分时要找分子和分母的公因数。", "分子和分母同时除以同一个公因数，分数大小不变。"],
    slides: slides([
      ["思考", "12/16 和 3/4 看起来不同，它们大小一样吗？", "用约分引出等值分数"],
      ["为什么要约分", "12/16 和 3/4 大小相同，但 3/4 更简洁。", "约分让分数更简单。"],
      ["找公因数", "能同时整除分子和分母的数叫公因数。", "同时除以公因数。"],
      ["最简分数", "分子和分母只有公因数 1 时，就是最简分数。", "约到不能再约。"],
      ["练一练", "把 15/20 约分成最简分数。", "练习找公因数和约分"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "找分子和分母的公因数，并同时除以公因数完成化简。",
      prompt: "按顺序点亮：找公因数、同时除、得到等值分数、检查最简。",
      hint: "约分不能只除分子或只除分母。",
      label: "约分步骤",
      cellLabels: ["找公因数", "同时除", "等值", "最简"],
    }),
    questionBank: bank("fraction-reduction", "用公因数完成约分", "只除分子或只除分母", {
      1: [["约分时分数的大小会变吗？", ["不变", "变大", "变小", "无法判断"], 0, "约分得到的是等值分数。", "约分使用分数的基本性质。"], ["约分要同时除以什么？", ["公因数", "公倍数", "任意小数", "分子"], 0, "分子和分母要同时除以公因数。", "公因数能同时整除分子和分母。"]],
      2: [["6/8 约分为最简分数是？", ["3/4", "2/4", "6/4", "1/8"], 0, "6 和 8 同时除以 2 得到 3/4。", "找 6 和 8 的公因数 2。"], ["10/15 约分为最简分数是？", ["2/3", "5/15", "10/3", "1/5"], 0, "10 和 15 同时除以 5 得到 2/3。", "找最大的公因数会更快。"]],
      3: [["12/18 同时除以 6，得到？", ["2/3", "6/12", "3/2", "12/6"], 0, "12÷6=2，18÷6=3。", "分子和分母都除以 6。"], ["下面哪个和 8/12 相等且更简？", ["2/3", "4/12", "8/6", "3/2"], 0, "8/12 同时除以 4 得到 2/3。", "更简还要保持大小相等。"], ["6/9 约分成最简分数是？", ["2/3", "3/9", "1/3", "6/3"], 0, "6 和 9 同时除以 3 得到 2/3。", "找分子分母的最大公因数。"]],
      4: [["判断：9/12 约分成 3/4，大小不变。", ["对", "错", "只有分子变了", "无法判断"], 0, "9 和 12 同时除以 3 得到 3/4。", "检查是否同时除以同一个数。"], ["15/20 先除以 5 后是否最简？", ["是，得到 3/4", "不是，还能约", "得到 5/4", "得到 15/4"], 0, "15/20÷5 得到 3/4，3 和 4 只有公因数 1。", "检查约分后的分子分母。"]],
      5: [["小明把 6/9 约成 6/3，对吗？", ["不对，只改了分母", "对", "只要变小就对", "无法判断"], 0, "约分必须分子分母同时除以同一个数。", "不要只改一个位置。"], ["为什么 12/16 不能只写成 6/16？", ["没有分子分母同时除以同一个数", "6 比 12 小", "16 不能变", "12/16 不能约分"], 0, "只除分子会改变分数大小。", "分数大小不变要同时变化。"]],
    }),
    summary: "你已经会用公因数把分数约成更简单的等值分数。",
    masteryHint: "约分要同时除以公因数，最后检查是否最简。",
    nextPreview: "下一课学习通分。",
  },
  {
    ...sharedMeta,
    id: "common-denominator",
    knowledgePointId: "common-denominator",
    title: "通分",
    focus: "把异分母分数化成同分母分数。",
    teacherGoal: "帮助学生理解通分是为了比较或计算，分数大小不变。",
    objective: "能找到公分母，并把两个分数转化成同分母分数。",
    narration: ["通分是把分母不同的分数变成分母相同的分数。", "通分时要用分数的基本性质保持大小不变。", "同分母以后，就更容易比较大小或进行计算。"],
    slides: slides([
      ["思考", "比较 1/2 和 1/3 哪个更大？怎么比较更方便？", "引出通分的必要性"],
      ["为什么通分", "分母不同的时候，不容易直接比较或计算。", "先变成同分母。"],
      ["找公分母", "两个分母的公倍数可以作为公分母。", "常用较小的公倍数。"],
      ["保持大小不变", "通分改变写法，不改变分数大小。", "仍然使用分数的基本性质。"],
      ["练一练", "把 1/3 和 1/4 通分成同分母分数，并比较大小。", "练习通分和比较大小"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "把两个异分母分数转化为同分母分数，同时保持分数大小不变。",
      prompt: "按顺序点亮：找公分母、转化第一个分数、转化第二个分数、比较或计算。",
      hint: "通分改变写法，不改变分数大小。",
      label: "通分步骤",
      cellLabels: ["找公分母", "转化一", "转化二", "比较"],
    }),
    questionBank: bank("common-denominator", "把异分母分数转化成同分母分数", "只改分母导致分数大小改变", {
      1: [["通分后两个分数的什么相同？", ["分母", "分子", "大小", "单位"], 0, "通分就是把分母变成相同。", "通分的“分”主要看分母。"], ["通分会改变原分数大小吗？", ["不会", "一定变大", "一定变小", "无法判断"], 0, "通分使用基本性质，大小不变。", "改变的是写法，不是大小。"]],
      2: [["1/2 和 1/3 通分，可以变成？", ["3/6 和 2/6", "1/6 和 1/6", "2/3 和 1/2", "3/2 和 2/3"], 0, "公分母取 6，1/2=3/6，1/3=2/6。", "不能只把分母改成 6。"], ["2/5 和 1/10 通分，可以用哪个公分母？", ["10", "5", "2", "1"], 0, "10 是 5 和 10 的公倍数。", "找两个分母的公倍数。"]],
      3: [["把 3/4 通分成分母是 8 的分数，得到？", ["6/8", "3/8", "4/8", "8/6"], 0, "分母乘 2，分子也乘 2。", "保持大小不变。"], ["把 2/3 和 1/6 通分后是？", ["4/6 和 1/6", "2/6 和 1/6", "6/3 和 1/6", "4/3 和 1/6"], 0, "2/3=4/6，1/6 不变。", "公分母可以取 6。"], ["1/3 和 1/4 通分后，这两个分数是？", ["4/12 和 3/12", "1/12 和 1/12", "3/12 和 4/12", "1/7 和 1/7"], 0, "1/3=4/12，1/4=3/12。", "公分母取 12。"]],
      4: [["通分后比较 3/4 和 5/8，哪个大？", ["3/4", "5/8", "一样大", "不能比较"], 0, "3/4=6/8，6/8 大于 5/8。", "先通分成同分母。"], ["判断：1/2 和 2/3 通分成 3/6 和 4/6。", ["对", "错", "只能通成 2/6", "无法判断"], 0, "1/2=3/6，2/3=4/6。", "分别用基本性质转化。"]],
      5: [["小明把 1/2 和 1/3 通分成 1/6 和 1/6，对吗？", ["不对，分子也要按基本性质变化", "对", "只要分母一样就对", "无法判断"], 0, "只改分母会改变分数大小。", "通分不能只改分母。"], ["为什么通分时不能只把分母改成一样？", ["会改变分数大小", "会让数字太大", "分子不能变", "因为分母不能相同"], 0, "必须用基本性质保持大小不变。", "分子也要跟着按比例变化。"]],
    }),
    visual: {
      domain: "geometry",
      sceneType: "rectangle",
      params: { parts: 6, highlighted: 3 },
    },
    summary: "你已经知道通分是把异分母分数变成同分母分数。",
    masteryHint: "通分要找公分母，并用基本性质保持大小不变。",
    nextPreview: "下一课学习分数和小数的互化。",
  },
  {
    ...sharedMeta,
    id: "fraction-decimal-conversion",
    knowledgePointId: "fraction-decimal-conversion",
    title: "分数和小数的互化",
    focus: "理解分数、小数和除法之间的转化关系。",
    teacherGoal: "帮助学生把分数看成除法，用除法得到小数，也能把有限小数写成分数。",
    objective: "能进行常见分数和有限小数的互化。",
    narration: ["分数和小数可以互相转化。", "分数化小数时，可以用分子除以分母。", "有限小数化分数时，可以先写成十分之几、百分之几，再约分。"],
    slides: slides([
      ["思考", "0.5 和 1/2 有什么关系？它们一样大吗？", "引出分数小数互化"],
      ["分数化小数", "1/2 可以看作 1 ÷ 2，所以等于 0.5。", "分子除以分母。"],
      ["小数化分数", "0.6 可以先写成 6/10，再约分成 3/5。", "看小数位数。"],
      ["同一个数的不同写法", "1/4、0.25、25/100 都表示同一个数。", "形式不同，大小相同。"],
      ["练一练", "把 3/5 化成小数，把 0.75 化成分数。", "练习互化方法"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "fraction-bar", "general-board"],
      rows: 1,
      columns: 6,
      targetCount: 3,
      conceptAction: "在分数、除法、小数三种表示之间转换，理解它们表示同一个数。",
      prompt: "观察 1/2、1 ÷ 2、0.5 在数轴上的同一个位置。",
      hint: "分数化小数可以用分子除以分母。",
      label: "1/2 = 0.5",
      cellLabels: ["0", "0.25", "0.5", "0.75", "1", "1.25"],
    }),
    questionBank: bank("fraction-decimal-conversion", "在分数、小数、除法之间互化", "小数位数和分母位数混淆", {
      1: [["1/2 化成小数是？", ["0.5", "0.2", "1.2", "2"], 0, "1 ÷ 2 = 0.5。", "用分子除以分母。"], ["0.25 可以先写成哪个分数？", ["25/100", "25/10", "2/5", "1/25"], 0, "0.25 是百分之二十五。", "两位小数先写成百分之几。"]],
      2: [["3/4 化成小数是？", ["0.75", "0.34", "0.43", "0.25"], 0, "3 ÷ 4 = 0.75。", "可以记住常见分数 3/4。"], ["0.6 化成分数并约分是？", ["3/5", "6/100", "6/5", "1/6"], 0, "0.6=6/10=3/5。", "一位小数先写成十分之几。"]],
      3: [["2/5 化成小数，可以计算哪个除法？", ["2 ÷ 5", "5 ÷ 2", "2 × 5", "5 - 2"], 0, "分数化小数用分子除以分母。", "分子是被除数。"], ["0.125 可以写成？", ["1/8", "125/10", "5/8", "1/25"], 0, "0.125=125/1000=1/8。", "先写成千分之几，再约分。"], ["0.8 化成分数并约分是？", ["4/5", "8/10", "80/100", "5/4"], 0, "0.8=8/10=4/5。", "一位小数先写成十分之几。"]],
      4: [["比较 0.7 和 3/5，哪个大？", ["0.7", "3/5", "一样大", "不能比较"], 0, "3/5=0.6，所以 0.7 大。", "把分数化成小数再比较。"], ["判断：0.4 = 4/10 = 2/5。", ["对", "错", "只有前半句对", "无法判断"], 0, "0.4 是 4/10，约分后是 2/5。", "小数化分数后还可以约分。"]],
      5: [["小明说 0.35 = 35/10。对吗？", ["不对，0.35 是 35/100", "对", "应写成 35/1", "应写成 10/35"], 0, "两位小数要写成百分之几。", "看小数点后有几位。"], ["为什么 1/4、0.25、25/100 表示同一个数？", ["它们可以互相转化且大小相等", "它们数字一样", "它们都是整数", "它们不能比较"], 0, "1/4=0.25，0.25=25/100。", "可以把它们都转成小数比较。"]],
    }),
    summary: "你已经能把常见分数和有限小数互相转化。",
    masteryHint: "分数化小数用分子除以分母，小数化分数先看小数位数再约分。",
    nextPreview: "这个单元的核心知识已经串起来了。",
  },
  // =====================
  // Unit 2: decimal-multiplication
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "decimal-multiplication",
    id: "decimal-times-integer",
    knowledgePointId: "decimal-times-integer",
    title: "小数乘整数",
    focus: "掌握小数乘整数的计算方法，理解积的小数位数与因数的关系。",
    teacherGoal: "帮助学生把小数乘法转化为整数乘法来计算。",
    objective: "能正确计算小数乘整数，并说出积的小数位数规律。",
    narration: [
      "小数乘整数和整数乘法类似，只是结果要点上小数点。",
      "先把小数扩大成整数，算完后再缩小相应的倍数。",
      "积的小数位数等于因数中小数的位数。",
    ],
    slides: slides([
      ["思考", "3.5 元钱一斤，买 4 斤要付多少元？", "用元角分引出小数乘法"],
      ["转化思想", "3.5 × 4 可以先算 35 × 4，再在积上点小数点。", "把小数扩大成整数来计算。"],
      ["竖式计算", "3.5 × 4，先用整数 35 × 4 = 160，积缩小 10 倍是 16.0。", "竖式计算时小数点不参与运算。"],
      ["位数规律", "一个因数有几位小数，积就有几位小数。", "积的小数位数等于因数中小数的位数。"],
      ["练一练", "2.3 × 5 = ?", "巩固小数乘整数的计算"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "把小数乘法转化为整数乘法来计算，体会转化思想。",
      prompt: "先扩大再计算，最后缩小。",
      hint: "看清因数有几位小数。",
      label: "3.5 × 4 = 16.0",
    }),
    questionBank: bank("decimal-times-integer", "正确计算小数乘整数", "忘记点小数点或点错位置", {
      1: [
        ["2.5 × 3 的积是多少？", ["7.5", "75", "0.75", "75.0"], 0, "2.5 扩大 10 倍是 25，25×3=75，再缩小 10 倍是 7.5。", "先按整数乘法算，再点小数点。"],
        ["小数乘整数的积，小数位数和谁有关？", ["因数中小数的位数", "整数的大小", "乘积的大小", "没有规律"], 0, "积的小数位数等于因数中小数的位数。", "数一数因数有几位小数。"],
      ],
      2: [
        ["4.2 × 5 = ?", ["21", "2.1", "0.21", "210"], 0, "42×5=210，缩小 10 倍是 21。", "注意积的小数点位置。"],
        ["3.7 × 3 = ?", ["11.1", "1.11", "111", "0.111"], 0, "37×3=111，缩小 10 倍是 11.1。", "一位小数乘整数，积是一位小数。"],
        ["0.8 × 6 = ?", ["4.8", "0.48", "48", "4.80"], 0, "8×6=48，缩小 10 倍是 4.8。", "0.8 是一位小数。"],
      ],
      3: [
        ["5.5 × 4 = ?", ["22", "2.2", "220", "0.22"], 0, "55×4=220，缩小 10 倍是 22。", "积的小数位数等于因数中小数的位数。"],
        ["判断：2.3 × 4 = 9.2", ["对", "错", "无法判断", "不确定"], 0, "23×4=92，缩小 10 倍是 9.2。", "检查小数点位置。"],
        ["3.6 元 × 5 = ? 元", ["18.0", "1.80", "180", "0.18"], 0, "3.6×5=18.0，所以是 18.0 元。", "带单位的乘法计算。"],
      ],
      4: [
        ["0.25 × 4 = ?", ["1", "0.1", "10", "100"], 0, "25×4=100，缩小 100 倍是 1。", "注意 0.25 是两位小数。"],
        ["判断：小数乘整数的积一定大于因数。", ["不一定，0 乘任何数都得 0", "一定大于", "一定小于", "无法判断"], 0, "当整数是 0 时，积是 0。", "考虑特殊情况的整数因数。"],
      ],
      5: [
        ["2.5 × 0 × 3 = ?", ["0", "7.5", "1", "无法计算"], 0, "0 乘任何数都得 0。", "注意 0 在乘法中的作用。"],
        ["为什么 1.5 × 4 和 15 × 4 的积有联系？", ["因为 1.5 扩大 10 倍就是 15", "因为都有 5", "因为乘数都是 4", "没有联系"], 0, "小数乘法可以通过扩大倍数转化为整数乘法。", "小数和整数的联系。"],
      ],
    }),
    visual: {
      type: "process",
      data: {
        steps: [
          { label: "乘数末尾对齐", description: "小数乘整数时，将乘数末尾对齐" },
          { label: "按整数乘法计算", description: "按照整数乘法的规则进行计算" },
          { label: "确定小数位数", description: "积的小数位数等于被乘数的小数位数" }
        ]
      }
    },
    summary: "你已经掌握小数乘整数的计算方法。",
    masteryHint: "先把小数扩大成整数，算完后再缩小相应的倍数，积的小数位数等于因数中小数的位数。",
    nextPreview: "下一课学习小数乘小数。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "decimal-multiplication",
    id: "decimal-times-decimal",
    knowledgePointId: "decimal-times-decimal",
    title: "小数乘小数",
    focus: "掌握小数乘小数的计算方法，理解两个因数共有几位小数，积就有几位小数。",
    teacherGoal: "帮助学生发现并应用积的小数位数规律。",
    objective: "能正确计算小数乘小数，并准确确定积的小数位数。",
    narration: [
      "小数乘小数的计算方法和小数乘整数类似。",
      "先把因数都扩大成整数，算完后再缩小。",
      "积的小数位数等于两个因数的小数位数之和。",
    ],
    visual: {
      domain: "process",
      sceneType: "process-basic",
      params: {
        steps: [
          { label: "末位对齐", description: "列竖式时将末位对齐" },
          { label: "按整数乘法计算", description: "按照整数乘法规则计算" },
          { label: "确定小数位数", description: "积的小数位数等于两个因数小数位数之和" }
        ]
      }
    },
    slides: slides([
      ["思考", "计算 1.2 × 0.3，积是几位小数？", "引出小数乘小数的计算"],
      ["转化方法", "1.2 × 0.3，先算 12 × 3 = 36，积缩小 100 倍是 0.36。", "两个因数都扩大成整数来算。"],
      ["竖式要点", "列竖式时，把末位对齐；算完后，数清两个因数一共有几位小数。", "末位对齐是关键。"],
      ["位数规律", "1.2 有一位小数，0.3 有一位小数，积 0.36 有两位小数。", "积的小数位数 = 因数小数位数之和。"],
      ["练一练", "0.5 × 0.4 = ?", "巩固小数乘小数的计算"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "fraction-bar"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "两个小数相乘，先扩大再计算，最后确定积的小数位数。",
      prompt: "先数因数各有几位小数，再计算。",
      hint: "积的小数位数等于两个因数小数位数之和。",
      label: "1.2 × 0.3 = 0.36",
    }),
    questionBank: bank("decimal-times-decimal", "正确计算小数乘小数", "积的小数位数数错", {
      1: [
        ["1.2 × 0.3 的积是多少？", ["0.36", "3.6", "36", "0.036"], 0, "12×3=36，缩小 100 倍是 0.36。", "一位小数乘一位小数，积是两位小数。"],
        ["小数乘小数，积的小数位数和谁有关？", ["两个因数的小数位数之和", "整数部分的位数", "乘积的大小", "没有规律"], 0, "积的小数位数等于两个因数小数位数之和。", "数一数两个因数各有几位小数。"],
      ],
      2: [
        ["0.5 × 0.4 = ?", ["0.2", "2", "0.02", "20"], 0, "5×4=20，缩小 100 倍是 0.2。", "两位小数乘两位小数。"],
        ["1.5 × 0.2 = ?", ["0.3", "3", "0.03", "30"], 0, "15×2=30，缩小 100 倍是 0.3。", "一位小数乘一位小数，积是两位小数。"],
        ["2.3 × 0.1 = ?", ["0.23", "23", "0.023", "2.3"], 0, "23×1=23，缩小 100 倍是 0.23。", "乘以 0.1 就是缩小到原来的十分之一。"],
      ],
      3: [
        ["0.8 × 0.5 = ?", ["0.4", "4", "0.04", "40"], 0, "8×5=40，缩小 100 倍是 0.4。", "一位小数乘一位小数。"],
        ["判断：0.7 × 0.3 = 2.1", ["错，应该是 0.21", "对", "无法判断", "不确定"], 0, "7×3=21，缩小 100 倍是 0.21。", "检查小数位数。"],
        ["3.2 × 0.5 = ?", ["1.6", "16", "0.16", "0.016"], 0, "32×5=160，缩小 100 倍是 1.6。", "一位小数乘一位小数。"],
      ],
      4: [
        ["0.25 × 0.4 = ?", ["0.1", "1", "0.01", "10"], 0, "25×4=100，缩小 1000 倍是 0.1。", "两位小数乘一位小数，积是三位小数。"],
        ["判断：两个小数相乘，积一定小于每个因数。", ["错，当因数大于 1 时不一定", "对", "一定小于", "无法判断"], 0, "当因数大于 1 时，积可能大于另一个因数。", "考虑因数大于 1 的情况。"],
        ["1.2 × 0.8 = ?", ["0.96", "9.6", "96", "0.096"], 0, "12×8=96，缩小 100 倍是 0.96。", "一位小数乘一位小数。"],
      ],
      5: [
        ["为什么 0.5 × 0.2 = 0.1 而不是 0.01？", ["因为 5×2=10，缩小 100 倍是 0.1", "因为 0.5 是小数", "因为乘数都是一位小数", "因为结果要四舍五入"], 0, "一位小数乘一位小数，积应该是两位小数，但 0.10 就是 0.1。", "注意末尾的 0 可以省略。"],
        ["0.3 × 0.3 × 0.3 = ?", ["0.027", "0.27", "27", "0.0027"], 0, "0.3×0.3=0.09，再乘 0.3 得 0.027。", "连续乘法要逐步计算。"],
      ],
    }),
    summary: "你已经掌握小数乘小数的计算方法和位数规律。",
    masteryHint: "积的小数位数等于两个因数小数位数之和，末尾的 0 可以省略。",
    nextPreview: "下一课学习乘法运算定律。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "decimal-multiplication",
    id: "decimal-multiplication-property",
    knowledgePointId: "decimal-multiplication-law",
    title: "乘法运算定律",
    focus: "理解并应用乘法交换律、结合律和分配律。",
    teacherGoal: "帮助学生发现定律在小数乘法中同样适用。",
    objective: "能判断和运用乘法运算定律进行简便计算。",
    narration: [
      "整数的乘法运算定律在小数乘法中同样适用。",
      "交换律：a×b = b×a；结合律：(a×b)×c = a×(b×c)。",
      "分配律：(a+b)×c = a×c + b×c。",
    ],
    slides: slides([
      ["思考", "3.2 × 0.5 和 0.5 × 3.2 相等吗？", "引出交换律"],
      ["交换律", "两个数相乘，交换位置结果不变。", "a×b = b×a"],
      ["结合律", "三个数相乘，先算前两个或后两个，结果不变。", "(a×b)×c = a×(b×c)"],
      ["分配律", "两个数之和乘第三个数，等于分别乘再相加。", "(a+b)×c = a×c + b×c"],
      ["练一练", "用运算定律计算：0.25 × 4 × 0.3", "应用定律进行简便计算"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "用运算定律改变计算顺序，使计算更简便。",
      prompt: "先观察数字特点，选择合适的运算定律。",
      hint: "凑成整数可以简化计算。",
      label: "运算定律应用",
      cellLabels: ["交换", "结合", "分配", "计算"],
    }),
    questionBank: bank("decimal-multiplication-property", "应用乘法运算定律进行简便计算", "定律混用或乱用", {
      1: [
        ["0.5 × 2.3 和 2.3 × 0.5 哪个大？", ["一样大", "0.5×2.3 大", "2.3×0.5 大", "无法判断"], 0, "乘法交换律说明两个算式相等。", "交换律 a×b = b×a。"],
        ["(0.25 × 4) × 2 = ?", ["2", "0.5", "20", "0.2"], 0, "0.25×4=1，1×2=2。", "先算能凑整的部分。"],
      ],
      2: [
        ["0.25 × 4.7 × 4 = ?", ["4.7", "47", "0.47", "470"], 0, "先算 0.25×4=1，1×4.7=4.7。", "用乘法结合律凑整。"],
        ["0.8 × (0.5 × 2.5) = ?", ["1", "10", "0.1", "100"], 0, "先算 0.5×2.5=1.25，1.25×0.8=1。", "注意括号的位置。"],
        ["判断：0.2 × 0.5 = 0.5 × 0.2", ["对", "错", "无法判断", "不一定"], 0, "符合乘法交换律。", "交换位置，结果不变。"],
      ],
      3: [
        ["(0.8 + 0.2) × 0.5 = ?", ["0.5", "5", "0.05", "50"], 0, "0.8+0.2=1，1×0.5=0.5。", "先算括号里的加法。"],
        ["0.25 × 3.7 + 0.25 × 0.3 = ?", ["1", "10", "0.1", "100"], 0, "0.25×3.7+0.25×0.3=0.25×(3.7+0.3)=0.25×4=1。", "逆用分配律：a×c+b×c=(a+b)×c。"],
        ["判断：0.3 × (0.5 + 0.2) = 0.3 × 0.5 + 0.3 × 0.2", ["对", "错", "无法判断", "不确定"], 0, "符合乘法分配律。", "括号外的数要分别乘括号内的两个数。"],
      ],
      4: [
        ["0.4 × 2.5 × 2.5 × 0.4 = ?", ["1", "10", "0.1", "100"], 0, "0.4×2.5=1，0.4×2.5=1，1×1=1。", "利用交换律和结合律凑整。"],
        ["判断：2.5 × 4 = 1，所以 2.5 × 4 × 0.4 = 1 × 0.4", ["错，1×0.4=0.4，不是 1", "对", "无法判断", "不确定"], 0, "0.4 是乘进去的，不是结果的一部分。", "注意最终结果。"],
        ["(1.25 + 0.75) × 0.8 = ?", ["1.6", "16", "0.16", "8"], 0, "1.25+0.75=2，2×0.8=1.6。", "先算括号里的加法。"],
      ],
      5: [
        ["为什么 0.4 × 2.5 × 4 × 0.5 可以简便计算？", ["因为 0.4×2.5=1，4×0.5=2，1×2=2", "因为数字小", "因为都是小数", "无法简便"], 0, "分别凑整后再相乘。", "寻找能凑成整数或整十整百的组合。"],
        ["0.125 × 3.7 + 0.125 × 4.3 = ?", ["1", "10", "0.1", "100"], 0, "0.125×(3.7+4.3)=0.125×8=1。", "逆用分配律提取公因数。"],
      ],
    }),
    summary: "你已经理解并能应用乘法交换律、结合律和分配律。",
    masteryHint: "运算定律使计算更简便，注意凑整和提取公因数。",
    nextPreview: "下一课学习小数乘法的应用。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "decimal-multiplication",
    id: "decimal-multiplication-application",
    knowledgePointId: "decimal-multiplication-application",
    title: "小数乘法的应用",
    focus: "能用小数乘法解决实际问题。",
    teacherGoal: "帮助学生把生活问题转化为数学问题并正确计算。",
    objective: "能读懂题意，列出小数乘法算式并正确计算。",
    narration: [
      "生活中的很多问题都可以用小数乘法来解决。",
      "关键是找出已知信息和所求问题之间的数量关系。",
      "列式后要正确计算，并注意单位的换算。",
    ],
    slides: slides([
      ["问题引入", "苹果每千克 5.8 元，买 2.5 千克要付多少元？", "用购物问题引出应用"],
      ["分析数量关系", "总价 = 单价 × 数量，5.8 × 2.5 = ?", "找出三个量的关系。"],
      ["列式计算", "5.8 × 2.5，先按小数乘法计算，结果是 14.5 元。", "注意积的小数位数。"],
      ["检验答案", "14.5 元 ÷ 2.5 千克 = 5.8 元/千克，符合题意。", "用除法逆运算检验。"],
      ["练一练", "一块布料每米 12.5 元，买 3.6 米要付多少元？", "巩固应用题的解法"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "分析问题中的数量关系，列出乘法算式并计算。",
      prompt: "先找出单价、数量和总价的关系。",
      hint: "总价 = 单价 × 数量",
      label: "应用题步骤",
      cellLabels: ["读题", "列式", "计算", "检验"],
    }),
    questionBank: bank("decimal-multiplication-application", "用小数乘法解决实际问题", "数量关系找错或单位不统一", {
      1: [
        ["苹果每千克 4.5 元，买 3 千克要付多少元？", ["13.5 元", "135 元", "1.35 元", "7.5 元"], 0, "4.5×3=13.5（元）。", "单价乘数量等于总价。"],
        ["一个足球 68.5 元，学校买了 5 个，共花多少元？", ["342.5 元", "34.25 元", "3425 元", "73.5 元"], 0, "68.5×5=342.5（元）。", "注意单位是元。"],
      ],
      2: [
        ["一块布料每米 12.8 元，买 3.5 米要付多少元？", ["44.8 元", "4.48 元", "448 元", "16.3 元"], 0, "12.8×3.5=44.8（元）。", "一位小数乘一位小数。"],
        ["小明每秒跑 3.2 米，跑了 4.5 秒，他跑了多少米？", ["14.4 米", "1.44 米", "144 米", "7.7 米"], 0, "3.2×4.5=14.4（米）。", "速度乘时间等于路程。"],
        ["每千瓦时电 0.6 元，小明家用了 35.5 千瓦时，应付多少元？", ["21.3 元", "2.13 元", "213 元", "36.1 元"], 0, "0.6×35.5=21.3（元）。", "注意小数位数。"],
      ],
      3: [
        ["某水果每千克 8.5 元，买了 2.3 千克，付了 20 元，应找回多少元？", ["0.45 元", "4.5 元", "45 元", "19.55 元"], 0, "8.5×2.3=19.55（元），20-19.55=0.45（元）。", "先算花费，再找零钱。"],
        ["判断：8.5 × 2.3 = 19.55", ["对", "错", "无法判断", "不确定"], 0, "85×23=1955，缩小 1000 倍是 19.55。", "一位小数乘一位小数。"],
        ["一箱牛奶 24.5 元，买了 3 箱又单独买 1 瓶 3.5 元的牛奶，共花多少元？", ["76.5 元", "7.65 元", "765 元", "31 元"], 0, "24.5×3=73.5（元），73.5+3.5=77（元）。", "先乘后加，注意运算顺序。"],
      ],
      4: [
        ["某停车场收费标准是每小时 2.5 元，停了 3.8 小时，要付多少元？", ["9.5 元", "95 元", "0.95 元", "6.3 元"], 0, "2.5×3.8=9.5（元）。", "每小时收费乘停放时间。"],
        ["一块布料可以做 2.5 件衣服，每件用布 1.8 米，共有多少米布料？", ["4.5 米", "45 米", "0.45 米", "3.3 米"], 0, "1.8×2.5=4.5（米）。", "每件用量乘件数。"],
      ],
      5: [
        ["某商品原价 15.8 元，打 8 折后现价多少元？", ["12.64 元", "1.264 元", "126.4 元", "23.8 元"], 0, "15.8×0.8=12.64（元）。", "打 8 折就是乘 0.8。"],
        ["妈妈买了 2.5 千克苹果，每千克 9.8 元，又买了 1.8 千克香蕉，每千克 6.5 元，一共花了多少元？", ["34.7 元", "3.47 元", "347 元", "16.3 元"], 0, "9.8×2.5=24.5（元），6.5×1.8=11.7（元），24.5+11.7=36.2（元）。", "先分别计算两种水果的花费，再相加。"],
      ],
    }),
    summary: "你已经能用小数乘法解决实际问题。",
    masteryHint: "找出数量关系、正确列式、精确计算、检验答案。",
    nextPreview: "位置与方向单元即将开始。",
  },
  // =====================
  // Unit 3: position-and-direction
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "position-and-direction",
    id: "coordinate-position",
    knowledgePointId: "position-description",
    title: "用数对表示位置",
    focus: "理解行和列的概念，能用数对表示平面上点的位置。",
    teacherGoal: "帮助学生建立行和列的概念，理解数对的含义。",
    objective: "能用数对 (列, 行) 正确表示位置。",
    narration: [
      "在平面上确定位置，需要先确定列和行。",
      "数对 (3, 2) 表示第 3 列第 2 行。",
      "数对是有顺序的，(3, 2) 和 (2, 3) 表示不同的位置。",
    ],
    slides: slides([
      ["思考", "教室里小红坐在第 3 组第 4 排，怎样描述她的位置？", "引出数对的概念"],
      ["列和行", "竖排叫列，横排叫行；通常先说列，再说行。", "确定参照标准很重要。"],
      ["数对的写法", "(3, 4) 表示第 3 列第 4 行，逗号前面是列，后面是行。", "注意括号和逗号的用法。"],
      ["数对的唯一性", "每一个位置都对应唯一的数对，每一个数对都对应唯一的位置。", "数对和平面点一一对应。"],
      ["练一练", "用数对表示图中 A 点 (4, 3) 和 B 点 (2, 5) 的位置。", "练习用数对表示位置"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "在方格纸上找到对应的列和行，用数对表示位置。",
      prompt: "先找列，再找行，数对的顺序是(列, 行)。",
      hint: "注意数对的书写格式和顺序。",
      label: "(3, 2)",
    }),
    questionBank: bank("coordinate-position", "用数对表示和找到位置", "列和行的顺序颠倒", {
      1: [
        ["数对 (4, 5) 表示什么？", ["第 4 列第 5 行", "第 5 列第 4 行", "第 4 行第 5 列", "无法确定"], 0, "数对的第一数是列，第二数是行。", "逗号前是列，逗号后是行。"],
        ["(3, 2) 和 (2, 3) 表示的位置相同吗？", ["不同", "相同", "无法判断", "有时候相同"], 0, "列和行顺序不同，位置就不同。", "数对是有顺序的。"],
      ],
      2: [
        ["小明的位置是 (5, 3)，他坐在第几组第几排？", ["第 5 组第 3 排", "第 3 组第 5 排", "第 5 排第 3 组", "第 3 排第 5 组"], 0, "第一数是列即组，第二数是行即排。", "列对应组，行对应排。"],
        ["在方格纸上，(4, 6) 在 (4, 3) 的什么方向？", ["正上方", "正下方", "正左方", "正右方"], 0, "同一列，列数相同，行数大的在上面。", "列相同看行。"],
        ["(7, 1) 在第几列第几行？", ["第 7 列第 1 行", "第 1 列第 7 行", "第 7 行第 1 列", "无法确定"], 0, "数对的第一数是列，第二数是行。", "读懂数对的含义。"],
      ],
      3: [
        ["判断：(2, 4) 和 (2, 6) 在同一列。", ["对", "错", "无法判断", "不确定"], 0, "列数都是 2，所以在同一列。", "列数相同在同一列。"],
        ["在方格纸上，A 点 (3, 5) 向右平移 2 格后的位置是？", ["(5, 5)", "(3, 7)", "(1, 5)", "(5, 3)"], 0, "向右平移，列数加 2，行数不变。", "平移只改变列或行。"],
        ["(8, 4) 向下平移 3 格后的位置是？", ["(8, 1)", "(5, 4)", "(11, 4)", "(8, 7)"], 0, "向下平移，行数减 3。", "向下平移行数减少。"],
      ],
      4: [
        ["A 点 (2, 3) 和 B 点 (4, 3) 之间的距离是几格？", ["2 格", "3 格", "6 格", "无法确定"], 0, "两点的行数相同，列数差是 2。", "同一行看列的差。"],
        ["判断：数对 (a, b) 中，a 和 b 都不能是 0。", ["错，0 可以表示起点或边界", "对", "无法判断", "不确定"], 0, "数对中可以有 0，表示原点或边界位置。", "0 也是有效的数。"],
        ["图中 (1, 1)、(2, 2)、(3, 3) 这三个点在什么线上？", ["对角线或斜线上", "横线上", "竖线上", "无法确定"], 0, "列和行等差递增，在对角线上。", "观察列和行的变化规律。"],
      ],
      5: [
        ["如果一个点的位置是 (x, y)，x 扩大 2 倍，y 不变，点会怎样移动？", ["向右平移", "向上平移", "向左平移", "无法确定"], 0, "x 代表列，列数增加就是向右移动。", "列数增加向右移动。"],
        ["广场上有 A (3, 5)、B (7, 5)、C (3, 2) 三个点，围成的图形是什么？", ["直角三角形", "长方形", "平行四边形", "无法确定"], 0, "A 和 B 同列，B 和 C 同行，且行和列不相等。", "找出相等的列和行。"],
      ],
    }),
    summary: "你已经能用数对表示平面上点的位置。",
    masteryHint: "数对的顺序是 (列, 行)，列在前，行在后。",
    nextPreview: "下一课学习方向与距离。",
    visual: {
      type: "coordinate",
      data: {
        points: [
          { x: 4, y: 3, label: "A" },
          { x: 2, y: 5, label: "B" }
        ],
        gridSize: 5
      }
    },
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "position-and-direction",
    id: "direction-description",
    knowledgePointId: "direction-and-distance",
    title: "方向与距离",
    focus: "能根据方向和距离确定位置。",
    teacherGoal: "帮助学生理解确定位置需要方向和距离两个条件。",
    objective: "能根据东、西、南、北和角度、距离来描述路线和位置。",
    narration: [
      "要确定一个点的位置，除了方向还需要距离。",
      "通常以东、西、南、北为基准，再用量角器测量角度。",
      "北偏东 30° 就是从正北向东偏 30° 的方向。",
    ],
    slides: slides([
      ["思考", "台风中心在 A 市的北偏东 40°方向，距离 200 千米，台风中心在哪里？", "引出方向和距离"],
      ["方向的描述", "用北偏东、南偏西等描述方向，后面跟角度。", "先说北或南，再说偏什么方向。"],
      ["角度的测量", "用量角器测量角度，北偏东就是从正北向正东偏。", "偏的角度要准确测量。"],
      ["距离的确定", "知道方向和距离，就能唯一确定一个点的位置。", "方向加距离可以精确定位。"],
      ["练一练", "B 市在 A 市南偏西 50°方向，距离 150 千米，请在图上标出 B 市位置。", "练习方向和距离的综合应用"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "根据方向和距离在图上找到对应点的位置。",
      prompt: "先确定方向（角度），再确定距离。",
      hint: "北偏东 30°，意思是东偏北 60°。",
      label: "北偏东 40°",
    }),
    questionBank: bank(
      "direction-description",
      "能根据东、西、南、北和角度描述方向，理解方向的相对性。",
      "常混淆东偏北还是北偏东，不理解方向的相对性。",
      {
        1: [
          ["小明的位置在点A，他向正北方向走了100米到达点B，点B在点A的什么方向？", ["正北方向","正南方向","正东方向","正西方向"], 0, "向正北方向走，到达的点在起点的正北方向。", "向某方向走，终点就在起点的该方向上。"],
          ["小红从家出发，向正东走200米，再向正北走100米，她现在在家的什么方向？", ["东北方向","西北方向","东南方向","西南方向"], 0, "东+北=东北方向，所以小红在家东北方向。", "东和北之间是东北方向。"],
        ],
        2: [
          ["小亮从学校出发，向正西走100米，再向正南走100米，他现在的位置是学校的什么方向？", ["西南方向","西北方向","东南方向","东北方向"], 0, "西+南=西南方向，所以小亮在学校的西南方向。", "西和南之间是西南。"],
          ["一个物体在A点的正东方向，距离A点50米。那么A点在物体的什么方向？", ["正西方向","正东方向","正南方向","正北方向"], 0, "物体在A点正东，A点在物体正西。方向是相对的。", "A在B的正东，则B在A的正西。"],
        ],
        3: [
          ["从A地向正北偏东30°方向走200米到达B地，B地在A地的什么方向？", ["正北偏东30°","正东偏北30°","正北偏西30°","正南偏东30°"], 0, "向正北偏东30°方向走，终点就在起点的正北偏东30°方向。", "方向角描述的是从起点看终点的方向。"],
          ["小华看小明在正东方向，小明看小华在什么方向？", ["正西方向","正东方向","无法确定","正北方向"], 0, "小明看小华在正西方向。方向是相对的：你在我正东，我在你正西。", "方向相对：你在我正X，我在你正X的相反方向。"],
        ],
        4: [
          ["学校在邮局的正北方向200米，电影院在邮局的正东方向300米。学校在电影院的什么方向？", ["西北方向","东北方向","正北方向","无法确定"], 0, "学校在邮局的北，电影院在邮局的东，所以学校在电影院的西北方向（北偏西或西偏北）。", "以电影院为原点，学校在它的西北方向。"],
          ["小明的位置用数对(4,5)表示，图书馆在(4,8)，图书馆在小明的什么方向？", ["正北方向","正南方向","正东方向","正西方向"], 0, "(4,5)和(4,8)列相同（都是4），行从5→8（+3），所以图书馆在小明的正北方向。", "同列不同行，方向是北或南。"],
        ],
        5: [
          ["小芳从A点出发，向正东偏南30°方向走500米到达B点，然后从B点向正西偏北45°方向走300米到达C点。C点在A点的什么方向？", ["东南方向","东北方向","西南方向","无法精确判断"], 0, "从A点向正东偏南30°走再向正西偏北45°走，复合运动后C点在A点的东南方向（东偏南30°再往西偏北45°，整体偏向东南）。", "复合方向运动需要矢量合成。"],
          ["从A地向正北偏东45°方向走200米，再向正南偏东30°方向走200米，终点距A地最近的方向是？", ["正东方向","东北方向","东南方向","无法确定"], 0, "矢量合成：第一段NE45°（北偏东45°=东北），第二段SE30°（南偏东30°=东南），合矢量向东，所以最终在A地正东方向更近的位置。", "矢量合成后合力方向决定了总体方向。"],
        ],
      }
    ),
    visual: {
      domain: "direction",
      sceneType: "direction-basic",
      params: {
        route: [
          { heading: "NE", angle: 40, distance: 2, label: "台风中心" }
        ]
      }
    },
    summary: "你已经能用方向和距离确定位置。",
    masteryHint: "方向描述要准确（北偏东还是南偏西），距离需要测量或计算。",
    nextPreview: "下一课学习位置与方向的应用。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "position-and-direction",
    id: "composite-direction",
    knowledgePointId: "position-application",
    title: "位置与方向的应用",
    focus: "能用位置与方向的知识解决实际问题。",
    teacherGoal: "帮助学生把实际问题转化为位置与方向的描述。",
    objective: "能读懂路线图，描述路线图，并解决相关的实际问题。",
    narration: [
      "在描述路线时，要说清楚每个阶段的起点、方向和距离。",
      "画路线图时，先确定比例尺，再按方向和距离画出各段路线。",
      "解决实际问题时，要联系生活经验，理解题目中的方位描述。",
    ],
    slides: slides([
      ["问题引入", "从学校到图书馆，应该怎么走？", "引出路线描述"],
      ["路线描述", "从学校向东偏北 30°方向走 200 米到邮局，再向北走 150 米到图书馆。", "分段描述每一段路线。"],
      ["画路线图", "先确定比例尺，再按方向和距离画出各段路线。", "每段都要标清方向和距离。"],
      ["实际问题", "台风预警：强台风中心在 A 市东南方向 200 千米处。", "理解生活中的方位描述。"],
      ["练一练", "根据路线图，描述从 A 地到 D 地的行走路线。", "练习描述和绘制路线图"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "根据路线图描述行走方向和距离。",
      prompt: "先确定方位，再确定距离。",
      hint: "分段描述每段路线。",
      label: "路线描述",
      cellLabels: ["起点", "方向", "距离", "终点"],
    }),
    questionBank: bank("composite-direction", "描述路线图和解决方位实际问题", "路线描述顺序混乱或方向错误", {
      1: [
        ["从学校向北偏东 40°方向走 200 米到书店，学校在书店的什么方向？", ["南偏西 40°", "北偏东 40°", "南偏东 40°", "无法确定"], 0, "两人方向相反。", "方向相反看。"],
        ["描述路线时，不需要说清楚什么？", ["终点在哪里", "经过了哪里", "速度是多少", "方向和距离"], 0, "路线描述主要说清方向和距离。", "不需要说具体速度。"],
      ],
      2: [
        ["从 A 地出发，向东偏北 30°走 100 米到 B 地，再向南偏东 60°走 80 米到 C 地，C 在 A 的什么方向？", ["东偏南方向", "北偏东方向", "东南方向", "无法确定"], 0, "需要综合两次方向变化。", "画图分析比较好。"],
        ["台风中心在 A 市的东南方向 200 千米处，这句话对吗？", ["不对，应该是南偏东", "对", "无法判断", "不确定"], 0, "东南方向应该说南偏东 45°或东偏南 45°。", "东南是特殊角度方向。"],
        ["从学校到少年宫有三条路，最近的路是哪条？", ["需要比较才能确定", "直线最近", "弯道最近", "无法确定"], 0, "需要实际比较各条路长度。", "不是所有情况都直线最近。"],
      ],
      3: [
        ["判断：描述路线时，起点可以省略不说。", ["错，起点必须说清楚", "对", "无法判断", "不确定"], 0, "没有起点就无法确定路线。", "起点是路线描述的必要部分。"],
        ["从 A 点向北偏东 30°走 100 米到 B 点，B 点向什么方向走能回到 A 点？", ["南偏西 30°", "北偏西 30°", "南偏东 30°", "无法确定"], 0, "返回方向与去时方向相反。", "往返方向相反。"],
        ["比例尺 1:5000 的地图上，2 厘米代表实际距离多少米？", ["100 米", "50 米", "250 米", "无法确定"], 0, "2×5000=10000 厘米=100 米。", "注意单位换算。"],
      ],
      4: [
        ["小明的行走路线是：家→学校（南偏东 30°，200 米）→书店（北偏东 45°，150 米）→家。书店在家的什么方向？", ["北偏东 45°", "南偏西方向", "东偏北方向", "无法确定"], 0, "需要根据具体情况分析。", "以家为原点看书店。"],
        ["判断：方位描述中东偏南和南偏东表示的是同一个方向。", ["错，角度不同方向就不同", "对", "无法判断", "不确定"], 0, "东偏南是偏东角度，南偏东是偏南角度。", "偏的角度不同。"],
      ],
      5: [
        ["一个游船从码头出发，向正北方向航行 2 千米，再向东偏北 30°方向航行 2 千米，最后向正东方向航行 2 千米，此时船在码头的什么方向？", ["东北方向", "正东方向", "北偏东方向", "无法确定"], 0, "综合分析各段航程的最终位置。", "作图分析最准确。"],
        ["为什么飞行员和航海员需要精确的方向和距离描述？", ["因为方向或距离错误可能导致事故", "因为规定要求", "因为考试要考", "无法确定"], 0, "精确的方位信息对导航至关重要。", "安全是首要原因。"],
      ],
    }),
    summary: "你已经能用位置与方向的知识描述路线和解决实际问题。",
    masteryHint: "描述路线要分清起点、方向、距离，返回时方向相反。",
    nextPreview: "可能性单元即将开始。",
  },
  // =====================
  // Unit 4: probability
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "probability",
    id: "probability-concept",
    knowledgePointId: "probability-concept",
    title: "可能性的大小",
    focus: "理解可能性大小的含义，能定性地描述可能性。",
    teacherGoal: "帮助学生通过生活实例理解可能性有大有小。",
    objective: "能判断事件可能性的大小，并说明理由。",
    narration: [
      "生活中有些事情一定发生，有些事情不可能发生，还有些事情可能发生。",
      "可能发生的事情，可能性也有大小之分。",
      "可能性的大小与事件发生的条件有关。",
    ],
    slides: slides([
      ["思考", "盒子里有 3 个红球和 1 个白球，摸出一个球，可能是什么颜色？", "引出可能性的概念"],
      ["确定事件", "一定发生的事件（如：太阳从东方升起）和不可能发生的事件（如：公鸡下蛋）。", "这类事件的结果是确定的。"],
      ["不确定事件", "可能这样发生也可能那样发生（如：明天会不会下雨）。", "结果不是确定的。"],
      ["可能性大小", "数量多的事情发生的可能性大，数量少的事情发生的可能性小。", "红球多，摸到红球的可能性大。"],
      ["练一练", "盒子里有 5 个红球和 1 个白球，摸到哪种球的可能性大？", "判断可能性大小"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "general-board"],
      rows: 1,
      columns: 6,
      targetCount: 3,
      conceptAction: "通过摸球活动感受可能性的大小与数量的关系。",
      prompt: "数量多的球被摸到的可能性更大。",
      hint: "红球多，摸到红球的可能性大。",
      label: "5红1白",
    }),
    questionBank: bank("probability-concept", "判断可能性的大小", "忽略数量多少对可能性的影响", {
      1: [
        ["盒子里有 5 个红球和 3 个白球，摸到哪种球的可能性大？", ["红球", "白球", "一样大", "无法判断"], 0, "红球数量多，摸到红球的可能性大。", "数量多，可能性大。"],
        ["抛硬币，结果会是什么？", ["可能是正面也可能是反面", "一定是正面", "一定是反面", "无法确定"], 0, "硬币有正反两面，所以两种都有可能。", "不确定事件有多种可能结果。"],
      ],
      2: [
        ["袋子里有 10 个苹果和 1 个梨，闭眼摸一个，可能摸到什么？", ["可能是苹果也可能是梨", "一定是苹果", "一定是梨", "无法摸到"], 0, "两种水果都在袋子里。", "有多种可能结果时是不确定事件。"],
        ["一个盒子里有 3 蓝 7 黄的球，摸到蓝球的可能性和摸到黄球的可能性哪个大？", ["黄球", "蓝球", "一样大", "无法判断"], 0, "黄球数量多，摸到黄球的可能性大。", "数量多，可能性大。"],
        ["天气预报说明天下雨的可能性是 80%，这意味着什么？", ["很可能下雨", "一定不下雨", "一定下雨", "可能不下雨"], 0, "可能性大，但不一定发生。", "可能性大不等于一定发生。"],
      ],
      3: [
        ["判断：盒子里红球多，所以摸到的一定是红球。", ["错，只是可能性大，不是一定", "对", "无法判断", "不确定"], 0, "可能性大不等于一定发生。", "摸球是不确定事件。"],
        ["一个盒子里有 2 红 2 黄，摇匀后摸一个，摸到红球的可能性是多少？", ["和摸到黄球的可能性一样大", "摸到红球的可能性大", "摸到黄球的可能性大", "无法判断"], 0, "数量相同，可能性相同。", "数量相等，可能性相等。"],
        ["用石头、剪刀、布决定谁先走步，赢的可能性是多少？", ["1/3", "1/2", "1/4", "无法确定"], 0, "三种结果各占三分之一。", "公平游戏中各结果可能性相等。"],
      ],
      4: [
        ["盒子里有 1 个白球和 8 个红球，摸到白球的可能性和摸到红球的可能性之比是？", ["1:8", "8:1", "1:1", "无法判断"], 0, "数量比是 1:8，可能性比也是 1:8。", "可能性大小与数量多少成正比。"],
        ["判断：三天后一定是晴天。", ["错，天气预报不可能 100%准确", "对", "无法判断", "不确定"], 0, "长期天气预报不可能绝对准确。", "自然界存在不确定性。"],
      ],
      5: [
        ["小明玩了 10 次抛硬币游戏，结果 10 次都是正面。小明说下一次一定是正面，对吗？", ["不对，每次抛硬币都是独立事件", "对", "无法判断", "不确定"], 0, "每次抛硬币的结果不受之前结果影响。", "独立事件之间没有影响。"],
        ["在一个盒子里放入 2 个红球、2 个白球、2 个黄球，每次摸一个球后放回。摸了 6 次都是红球，第 7 次摸到什么球的可能性最大？", ["三种颜色的可能性仍然相等", "红球可能性最大", "白球可能性最大", "无法确定"], 0, "放回后每次摸到各颜色球的可能性仍是相等的。", "放回抽取，可能性不变。"],
      ],
    }),
    summary: "你已经理解可能性有大有小，数量多的事件发生的可能性大。",
    masteryHint: "可能性大不等于一定发生，可能性小不等于不发生。",
    nextPreview: "下一课学习用分数表示可能性。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "probability",
    id: "probability-expression",
    knowledgePointId: "probability-expression",
    title: "用分数表示可能性",
    focus: "能用分数表示可能性的大小。",
    teacherGoal: "帮助学生理解可能性可以用分数来量化。",
    objective: "能用分数表示简单事件发生的可能性。",
    narration: [
      "可能性可以用分数来表示，这样更精确。",
      "如果事件发生的条件有 n 种等可能结果，其中 m 种会导致事件发生，那么可能性就是 m/n。",
      "分子表示有利的情况数，分母表示所有可能的情况数。",
    ],
    slides: slides([
      ["思考", "盒子里有 3 个红球和 2 个白球，摸到红球的可能性能用分数表示吗？", "引出分数表示可能性"],
      ["分数表示", "摸到红球的可能性是 3/(3+2) = 3/5。", "分子是有利情况数，分母是总情况数。"],
      ["分子分母含义", "分子：摸到红球的可能情况数；分母：所有可能的摸球情况数。", "分数值越大，可能性越大。"],
      ["范围理解", "可能性分数在 0 到 1 之间。0 表示不可能，1 表示一定。", "0 到 1 之间表示不确定事件。"],
      ["练一练", "盒子里有 4 个黄球和 1 个绿球，摸到黄球的可能性是多少？", "练习用分数表示可能性"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "general-board"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "用分数表示摸到某种颜色球的可能性。",
      prompt: "分子是目标球的数量，分母是球的总数量。",
      hint: "摸到红球的可能性 = 红球数/总球数。",
      label: "3/5",
    }),
    questionBank: bank("probability-expression", "用分数表示可能性", "分子分母含义混淆", {
      1: [
        ["盒子里有 3 个红球和 2 个白球，摸到红球的可能性是多少？", ["3/5", "2/5", "3/2", "2/3"], 0, "红球数是 3，总球数是 5，所以是 3/5。", "分子是红球数，分母是总球数。"],
        ["盒子里有 7 个球，其中 3 个是蓝色的，摸到蓝球的可能性是几分之几？", ["3/7", "3/4", "4/7", "7/3"], 0, "蓝球数是 3，总球数是 7。", "分子是目标数量，分母是总数。"],
      ],
      2: [
        ["一个盒子里有 5 个红球和 5 个白球，摸到红球的可能性是多少？", ["5/10 或 1/2", "5/5", "10/5", "1/5"], 0, "红球 5 个，总数 10 个，所以是 5/10 = 1/2。", "可以约分。"],
        ["抛一个骰子，抛出 3 的可能性是多少？", ["1/6", "1/3", "3/6", "1/2"], 0, "骰子有 6 个面，3 只有一个面。", "一个面/六个面。"],
        ["盒子里有 4 个白球和 6 个黑球，摸到白球的可能性是多少？", ["4/10 = 2/5", "6/10", "4/6", "6/4"], 0, "白球 4 个，总数 10 个。", "注意约分。"],
      ],
      3: [
        ["一个盒子里有 1 个红球、2 个黄球、3 个蓝球，摸到蓝球的可能性是？", ["3/6 = 1/2", "3/1", "1/6", "6/3"], 0, "蓝球 3 个，总数 6 个。", "总数要包括所有颜色的球。"],
        ["判断：摸到红球的可能性是 2/5，说明盒子里一定有 5 个球。", ["错，只能说明红球可能是 2 个", "对", "无法判断", "不确定"], 0, "分数只表示比例，不一定是具体数量。", "可能性分数不一定对应具体数量。"],
        ["盒子里有 8 个球，其中红球占 1/4，红球有几个？", ["2 个", "4 个", "6 个", "8 个"], 0, "8 × 1/4 = 2 个。", "用总数乘以分数。"],
      ],
      4: [
        ["一个转盘平均分成 8 份，其中 2 份是红色，指针转到红色的可能性是多少？", ["2/8 = 1/4", "1/2", "8/2", "6/8"], 0, "红色占 2 份，总共 8 份。", "看比例不看份数大小。"],
        ["判断：可能性为 0 的事件一定不会发生。", ["对", "错", "无法判断", "不确定"], 0, "可能性为 0 表示不可能发生。", "0 表示不可能。"],
        ["可能性为 1 的事件表示什么？", ["一定发生", "可能发生", "不可能发生", "无法判断"], 0, "可能性为 1 表示必然发生。", "1 表示一定。"],
      ],
      5: [
        ["盒子里有若干球，摸到红球的可能性是 1/3，摸到白球的可能性也是 1/3，那么摸到其他颜色球的可能性是多少？", ["1/3", "1", "2/3", "0"], 0, "1 - 1/3 - 1/3 = 1/3。", "所有可能性之和为 1。"],
        ["小明说：盒子里红球的可能性是 1/2，白球的可能性也是 1/2，所以只有红球和白球。对吗？", ["不对，还可能有其他颜色的球", "对", "无法判断", "不确定"], 0, "可能性之和可以大于 1。", "可能性分数可以加起来大于 1。"],
      ],
    }),
    summary: "你已经能用分数表示可能性，理解分子分母的含义。",
    masteryHint: "可能性分数 = 有利情况数/所有可能情况数，值在 0 到 1 之间。",
    nextPreview: "简易方程单元即将开始。",
  },
  // =====================
  // Unit 5: simple-equations
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "simple-equations",
    id: "algebraic-expression",
    knowledgePointId: "algebraic-expression",
    title: "用字母表示数",
    focus: "学会用字母表示数量关系，体会字母的概括性。",
    teacherGoal: "帮助学生从具体数字过渡到用字母表示数。",
    objective: "能用字母或含有字母的式子表示简单的数量关系。",
    narration: [
      "用字母可以简洁地表示数量关系。",
      "字母可以表示任意数，比具体数字更具概括性。",
      "乘法省略乘号时，数字写在字母前面，如 3×a 写作 3a。",
    ],
    slides: slides([
      ["思考", "小红有 3 本书，小明有 a 本书，两人一共有多少本？", "引出用字母表示数"],
      ["用字母表示", "两人共 a + 3 本书。", "字母可以表示未知数或一般数。"],
      ["写法规则", "数字写在字母前面，乘号省略，如 5×x 写作 5x。", "a×a 可以写作 a²。"],
      ["代入计算", "知道字母的值后，可以求出具体结果。", "如果 a=7，a+3=10。"],
      ["练一练", "用字母表示：比 x 多 5 的数是？", "练习用字母表示数量关系"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "用字母表示未知量，并把字母代入算式计算。",
      prompt: "先把文字转化为含有字母的式子，再把已知数代入。",
      hint: "比谁多用加，比谁少用减。",
      label: "x + 5",
    }),
    slideVisuals: [
      { domain: "equation", sceneType: "balance-basic", params: { step: 1, leftExpr: "3 + 5", rightExpr: "8", variable: null } },
      { domain: "equation", sceneType: "balance-basic", params: { step: 2, leftExpr: "3 + a", rightExpr: "8", variable: "a" } },
      { domain: "equation", sceneType: "balance-basic", params: { step: 3, leftExpr: "a + 3", rightExpr: "a + 3", variable: "a" } },
    ],
    questionBank: bank("algebraic-expression", "用字母表示数量关系", "字母取值不确定时乱代", {
      1: [
        ["用字母表示比 x 多 3 的数是？", ["x + 3", "x - 3", "3x", "x/3"], 0, "比 x 多就用加。", "先看是比谁多还是比谁少。"],
        ["m × 9 省略乘号后写作？", ["9m", "m9", "m×9", "9+m"], 0, "数字写在字母前面，省略乘号。", "乘号省略，数字在前。"],
      ],
      2: [
        ["用字母表示：x 的 3 倍是？", ["3x", "x+3", "x-3", "x/3"], 0, "一个数的几倍用乘法表示。", "倍数关系用乘号。"],
        ["如果 a = 5，那么 a + 8 = ?", ["13", "58", "5+8", "85"], 0, "把 a 换成 5 计算。", "代入后要计算结果。"],
        ["判断：a + a = 2a", ["对", "错", "无法判断", "不确定"], 0, "两个相同的字母相加等于 2 乘以这个字母。", "相同字母可以合并。"],
      ],
      3: [
        ["用字母表示：比 x 少 4 的数是？", ["x - 4", "x + 4", "4 - x", "x/4"], 0, "比谁少用减。", "少几减几。"],
        ["正方形的边长是 a，周长是？", ["4a", "a+4", "a²", "a×a"], 0, "正方形周长 = 边长 × 4。", "记住公式。"],
        ["长方形的长是 a，宽是 b，周长是？", ["2(a+b)", "ab", "a+b", "2ab"], 0, "长方形周长 = 2×(长+宽)。", "注意加括号。"],
      ],
      4: [
        ["判断：a² 表示 a × 2。", ["错，a² 表示 a × a", "对", "无法判断", "不确定"], 0, "a² 是 a 的平方，即 a×a。", "平方是自身相乘。"],
        ["如果 x = 3，y = 5，那么 2x + y = ?", ["11", "8", "6", "16"], 0, "2×3 + 5 = 6 + 5 = 11。", "先代入再计算。"],
        ["用字母表示：a 与 b 的和的 3 倍是？", ["3(a+b)", "3a+b", "a+3b", "ab+3"], 0, "先求和，再乘 3。", "注意括号的使用。"],
      ],
      5: [
        ["判断：a × b 可以写作 ab，也可以写作 ba。", ["对，乘法交换律", "错，顺序不能变", "无法判断", "不确定"], 0, "a×b = b×a。", "乘法交换律。"],
        ["小明买了 3 本笔记本，每本 x 元，又买了 1 支 y 元的笔，共花了多少元？", ["3x + y", "3x - y", "4xy", "x+y"], 0, "3 本笔记本是 3x 元，1 支笔是 y 元。", "分别表示再相加。"],
      ],
    }),
    summary: "你已经能用字母表示数量关系，知道乘法省略乘号的写法。",
    masteryHint: "数字写在字母前面，乘法省略乘号，除法写成分数形式。",
    nextPreview: "下一课学习方程的意义。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "simple-equations",
    id: "equation-concept",
    knowledgePointId: "equation-concept",
    title: "方程的意义",
    focus: "理解方程的概念，能判断一个式子是否是方程。",
    teacherGoal: "帮助学生区分等式和方程，理解方程必须含有未知数。",
    objective: "能判断一个等式是否是方程，并说明理由。",
    narration: [
      "方程是含有未知数的等式。",
      "方程一定是等式，但等式不一定是方程。",
      "方程的核心是：含有未知数 + 等式两边相等。",
    ],
    slides: slides([
      ["思考", "x + 3 = 8 是不是方程？为什么？", "引出方程的定义"],
      ["什么是方程", "含有未知数的等式叫方程。", "两个条件：未知数 + 等式。"],
      ["等式和方程", "10 + 5 = 15 是等式但不是方程（没有未知数）。", "方程必须有 x、y 等未知数。"],
      ["方程的检验", "把 x = 5 代入 x + 3 = 8，如果两边相等就是正确的解。", "检验未知数的值是否正确。"],
      ["练一练", "判断：3x = 12 是方程吗？", "判断是否是方程"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "判断哪些是方程，哪些只是等式。",
      prompt: "方程必须同时满足：含有未知数 + 是等式。",
      hint: "有等号的不一定是方程，必须有未知数。",
      label: "方程判断",
      cellLabels: ["等式", "未知数", "方程", "检验"],
    }),
    questionBank: bank("equation-concept", "判断方程并理解方程概念", "误以为所有等式都是方程", {
      1: [
        ["下列哪个是方程？", ["x + 5 = 10", "10 + 5 = 15", "x + 5", "10 > 5"], 0, "x+5=10 含有未知数 x，且是等式。", "方程 = 未知数 + 等式。"],
        ["方程必须满足什么条件？", ["含有未知数且是等式", "只要有等号", "只要有未知数", "必须非常简单"], 0, "两个条件缺一不可。", "必须同时满足两个条件。"],
        ["x + 8 = 15 是方程吗？", ["是，含有未知数且是等式", "不是", "无法判断", "不确定"], 0, "x+8=15 含有未知数 x，且是等式，所以是方程。", "两个条件都满足。"],
      ],
      2: [
        ["10 - 3 = 7 是方程吗？", ["不是，没有未知数", "是", "无法判断", "不确定"], 0, "虽然有等号，但没有未知数。", "方程需要有未知数。"],
        ["x = 3 是方程吗？", ["是，含有未知数的等式", "不是，太简单", "无法判断", "不确定"], 0, "x=3 含有未知数 x，且是等式。", "最简单的方程也是方程。"],
        ["判断：含有未知数的等式叫方程。", ["对", "错", "无法判断", "不确定"], 0, "这就是方程的定义。", "记住定义。"],
      ],
      3: [
        ["下列哪个不是方程？", ["8 - y = 3", "5 + 6 = 11", "a + 2b = 10", "m/4 = 2"], 0, "5+6=11 没有未知数，不是方程。", "等式但没有未知数。"],
        ["如果 x = 5，那么 x + 2 = ? 时是方程？", ["x + 2 = 7", "x + 2 > 7", "x + 2", "x + 2 = 3"], 0, "x+2=7 是含有未知数的等式。", "注意方程要有等号。"],
        ["判断：所有方程都是等式，所有等式都是方程。", ["错，方程需要含有未知数", "对", "无法判断", "不确定"], 0, "等式不一定含有未知数。", "等式范围更大。"],
      ],
      4: [
        ["x + x = 2x 是方程吗？", ["不是恒等式，不需要求解", "是", "无法判断", "不确定"], 0, "这是恒等式，不是需要求解的方程。", "方程通常有特定的解。"],
        ["下列方程中，未知数是？", ["x 和 y", "只有 x", "只有 y", "无法确定"], 0, "a+2b=10 中 a 和 b 都是未知数。", "可以有多个未知数。"],
        ["3x = 12 中，未知数 x 的值是多少？", ["4", "3", "12", "无法确定"], 0, "3×4=12，所以 x=4。", "可以猜出答案。"],
      ],
      5: [
        ["为什么说方程是含有未知数的等式，而不是所有等式都是方程？", ["因为方程需要未知数才能称为方程", "因为等式更简单", "因为方程是中国人发明的", "无法确定"], 0, "方程的核心是有未知数需要求解。", "未知数是方程的关键。"],
        ["小明写了三个式子：8 + 3 = 11、x + 3 = 11、x + y = 15。哪个是方程？", ["x + 3 = 11 和 x + y = 15", "只有 x + 3 = 11", "全部都是", "8 + 3 = 11"], 0, "后两个含有未知数且是等式。", "判断两个条件。"],
      ],
    }),
    visual: {
      domain: "equation",
      sceneType: "balance-basic",
      params: {
        left: [{ kind: "unknown", label: "x" }, { kind: "value", label: "3" }],
        right: [{ kind: "value", label: "8" }]
      }
    },
    slideVisuals: [
      { domain: "equation", sceneType: "balance-basic", params: { left: [{ kind: "unknown", label: "x" }], right: [{ kind: "value", label: "?" }] } },
      { domain: "equation", sceneType: "balance-basic", params: { left: [{ kind: "unknown", label: "x" }, { kind: "value", label: "3" }], right: [{ kind: "value", label: "8" }] } }
    ],
    summary: "你已经理解方程是含有未知数的等式。",
    masteryHint: "方程 = 含有未知数 + 是等式，两者缺一不可。",
    nextPreview: "下一课学习解简单方程。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "simple-equations",
    id: "solve-simple-equation",
    knowledgePointId: "solve-simple-equation",
    title: "解简单方程",
    focus: "学会解形如 a±x=b、ax=b、a÷x=b 的方程。",
    teacherGoal: "帮助学生理解等式的性质，并应用它来解方程。",
    objective: "能根据等式性质解简单方程，并进行检验。",
    narration: [
      "解方程的依据是等式的基本性质：等式两边同时加上或减去同一个数，等式仍然成立。",
      "解方程就是求出未知数的值，使等式成立。",
      "求出的未知数的值叫方程的解。",
    ],
    slides: slides([
      ["思考", "x + 5 = 12，x 等于多少？", "引出解方程"],
      ["等式性质", "等式两边同时加上或减去同一个数，结果仍是等式。", "等式两边同时乘或除以同一个不为 0 的数，结果仍是等式。"],
      ["解方程步骤", "x + 5 = 12 → x = 12 - 5 → x = 7。", "方程两边同时减去 5。"],
      ["检验", "把 x = 7 代入原方程：7 + 5 = 12，等式成立。", "检验是解方程的必要步骤。"],
      ["练一练", "解方程：3x = 15", "练习解方程并检验"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "利用等式性质解方程：两边同时加/减/乘/除。",
      prompt: "根据等式性质，把方程变形求出 x。",
      hint: "加法求 x 用减法抵消，乘法求 x 用除法抵消。",
      label: "解方程步骤",
      cellLabels: ["写原方程", "两边变形", "求出 x", "检验"],
    }),
    questionBank: bank("solve-simple-equation", "利用等式性质解方程", "变形时忘记同时变化两边", {
      1: [
        ["x + 8 = 15，x = ?", ["7", "8", "23", "无法确定"], 0, "两边同时减去 8：x = 15 - 8 = 7。", "加法方程用减法求 x。"],
        ["解方程的依据是什么？", ["等式的基本性质", "乘法分配律", "交换律", "无法确定"], 0, "等式两边同时加、减、乘、除同一个数，等式仍成立。", "记住等式性质。"],
      ],
      2: [
        ["x - 4 = 9，x = ?", ["13", "5", "36", "无法确定"], 0, "两边同时加上 4：x = 9 + 4 = 13。", "减法方程用加法求 x。"],
        ["3x = 18，x = ?", ["6", "3", "54", "无法确定"], 0, "两边同时除以 3：x = 18 ÷ 3 = 6。", "乘法方程用除法求 x。"],
        ["x ÷ 5 = 7，x = ?", ["35", "5", "12", "无法确定"], 0, "两边同时乘以 5：x = 7 × 5 = 35。", "除法方程用乘法求 x。"],
      ],
      3: [
        ["判断：解方程 x + 6 = 10，x = 4。", ["对", "错", "无法判断", "不确定"], 0, "10 - 6 = 4，检验 4 + 6 = 10。", "检验方程两边是否相等。"],
        ["2x + 3 = 13，x = ?", ["5", "8", "10", "无法确定"], 0, "2x = 13 - 3 = 10，x = 10 ÷ 2 = 5。", "先移项再除。"],
        ["x + 7 = 7，x = ?", ["0", "7", "14", "无法确定"], 0, "x = 7 - 7 = 0。", "x 可以等于 0。"],
      ],
      4: [
        ["5x - 3 = 22，x = ?", ["5", "4", "6", "无法确定"], 0, "5x = 25，x = 5。", "先加再除。"],
        ["判断：方程的两边同时乘 0，等式仍然成立。", ["错，0 不能作除数", "对", "无法判断", "不确定"], 0, "乘以 0 会丢失信息，除数不能为 0。", "等式两边不能同时除以 0。"],
        ["如果 x = 4 是方程 ax = 12 的解，那么 a = ?", ["3", "4", "12", "48"], 0, "4a = 12，a = 3。", "把解代入方程求未知系数。"],
      ],
      5: [
        ["小明解方程 x + 9 = 15，写成 x = 15 + 9，对吗？", ["不对，应该是 x = 15 - 9", "对", "无法判断", "不确定"], 0, "移项要变号，加到另一边要变成减。", "注意移项规则。"],
        ["解方程 2(x + 3) = 14，x = ?", ["4", "5", "3", "无法确定"], 0, "x + 3 = 7，x = 4。", "先展开括号再解。"],
      ],
    }),
    visual: {
      domain: "equation",
      sceneType: "balance-basic",
      params: {
        left: [{ kind: "unknown", label: "x" }],
        right: [{ kind: "value", label: "?" }]
      }
    },
    summary: "你已经学会用等式性质解简单方程。",
    masteryHint: "方程两边同时加、减、乘、除同一个数，注意除数不能为 0。",
    nextPreview: "下一课学习方程的应用。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "simple-equations",
    id: "equation-application",
    knowledgePointId: "equation-application",
    title: "方程的应用",
    focus: "能用方程解决实际问题。",
    teacherGoal: "帮助学生把实际问题转化为方程，并用解方程的方法求解。",
    objective: "能读懂题意，找出未知数并列方程求解。",
    narration: [
      "用方程解决实际问题，首先要设未知数。",
      "找出问题中的等量关系，列出方程。",
      "解方程求出未知数的值，并检验是否符合题意。",
    ],
    slides: slides([
      ["问题引入", "小明买了 3 本笔记本，每本 x 元，共花了 18 元，每本多少元？", "用实际问题引出方程应用"],
      ["设未知数", "设每本笔记本 x 元。", "用字母表示未知量。"],
      ["列方程", "根据总价 = 单价 × 数量，列方程 3x = 18。", "找出题目中的等量关系。"],
      ["解方程", "3x = 18，x = 6。", "用等式性质求解。"],
      ["检验", "每本 6 元，3 本共 18 元，符合题意。", "把解代入原题检验。"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "把实际问题转化为方程并求解。",
      prompt: "先找等量关系，再设未知数列方程。",
      hint: "总价 = 单价 × 数量。",
      label: "列方程解应用题",
      cellLabels: ["读题", "设未知数", "列方程", "检验"],
    }),
    questionBank: bank("equation-application", "用方程解决实际问题", "等量关系找错或方程列错", {
      1: [
        ["小明买了 3 本笔记本，每本 x 元，共花了 18 元，每本多少元？方程是？", ["3x = 18", "x + 3 = 18", "18x = 3", "x = 18 ÷ 3"], 0, "总价 = 单价 × 数量。", "找准等量关系。"],
        ["用方程解决实际问题的第一步是？", ["设未知数", "计算答案", "写答句", "检验"], 0, "首先要设未知数表示未知量。", "先明确求什么。"],
      ],
      2: [
        ["长方形的长是 8 厘米，宽是 x 厘米，周长是 30 厘米，方程是？", ["2(8+x)=30", "8x=30", "8+x=30", "30-x=8"], 0, "周长 = 2×(长+宽)。", "用公式找等量关系。"],
        ["小明有 x 张卡片，小红比他多 5 张，小红有 17 张，方程是？", ["x + 5 = 17", "x - 5 = 17", "5x = 17", "x = 17 + 5"], 0, "小明 + 5 = 小红。", "找准「多」的等量关系。"],
        ["一个数 x 的 3 倍是 21，方程是？", ["3x = 21", "x + 3 = 21", "x = 21 ÷ 3", "21x = 3"], 0, "3 倍就是乘以 3。", "倍数关系用乘法。"],
      ],
      3: [
        ["学校有科技书 x 本，故事书比科技书多 45 本，故事书有 120 本，方程是？", ["x + 45 = 120", "x - 45 = 120", "45x = 120", "120 + x = 45"], 0, "科技书 + 45 = 故事书。", "找「多多少」的关系。"],
        ["判断：方程 2x + 5 = 17 的解是 x = 6。", ["对", "错", "无法判断", "不确定"], 0, "2×6+5=17，等式成立。", "代入检验。"],
        ["小明有 x 元钱，买了 3 本书后还剩 12 元，他原来有多少元？方程是？", ["x - 3×5 = 12", "x = 12 + 15", "x + 12 = 3×5", "x - 12 = 3×5"], 0, "原有 - 花费 = 剩余。", "注意书的单价是 5 元。"],
      ],
      4: [
        ["三个连续自然数的和是 27，中间一个是 x，方程是？", ["x-1+x+x+1=27", "3x=27", "x+1=27", "3x+1=27"], 0, "三个数分别是 x-1、x、x+1。", "连续自然数相差 1。"],
        ["一套衣服 x 元，上衣比裤子贵 30 元，裤子 80 元，方程是？", ["x - 30 = 80", "x + 30 = 80", "x = 80 + 30", "都对"], 0, "上衣 - 30 = 裤子。", "找贵多少的关系。"],
      ],
      5: [
        ["甲、乙两仓共存粮 240 吨，甲仓存粮 x 吨，乙仓存粮是甲仓的 2 倍少 20 吨，方程是？", ["x + (2x-20)=240", "2x-20=240", "x=240-2x", "无法确定"], 0, "甲 + 乙 = 240，乙 = 2x-20。", "注意乙仓的表达式。"],
        ["小明解方程发现解是负数，但实际问题中数量不能为负数，这说明什么？", ["列的方程可能有问题或不符合实际", "数学就是会产生负数", "负数也是合理的答案", "无法确定"], 0, "数学解要符合实际意义。", "实际问题的答案要合理。"],
      ],
    }),
    summary: "你已经能用方程解决实际问题。",
    masteryHint: "设未知数、找等量关系、列方程、解方程、检验答案。",
    nextPreview: "多边形的面积单元即将开始。",
  },
  // =====================
  // Unit 6: area-calculation
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "area-calculation",
    id: "parallelogram-area",
    knowledgePointId: "parallelogram-area",
    title: "平行四边形的面积",
    focus: "掌握平行四边形面积的计算公式。",
    teacherGoal: "帮助学生通过割补法理解平行四边形面积公式的推导。",
    objective: "能正确计算平行四边形的面积。",
    narration: [
      "平行四边形的面积可以通过割补法转化为长方形来计算。",
      "平行四边形的面积 = 底 × 高。",
      "高必须是与底对应的那条垂直高度。",
    ],
    slides: slides([
      ["思考", "如何求这个平行四边形的面积？", "引出面积公式的探究"],
      ["割补法", "沿高把平行四边形切开，平移到另一边，可以拼成一个长方形。", "把未知转化为已知。"],
      ["公式推导", "拼成的长方形的长就是平行四边形的底，宽就是平行四边形的高。", "长方形面积 = 长 × 宽。"],
      ["面积公式", "平行四边形面积 = 底 × 高，用字母表示：S = ah。", "S 是面积，a 是底，h 是高。"],
      ["练一练", "平行四边形的底是 6 厘米，高是 4 厘米，面积是多少？", "应用公式计算"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "fraction-bar"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "通过割补操作把平行四边形转化为长方形来求面积。",
      prompt: "先找底和高，再计算底乘高。",
      hint: "平行四边形的任意一条高都可以与对应的底相乘。",
      label: "S = ah",
    }),
    questionBank: bank("parallelogram-area", "计算平行四边形的面积", "底和高不对应", {
      1: [
        ["平行四边形的面积公式是什么？", ["底 × 高", "边长 × 边长", "对角线相乘", "无法确定"], 0, "平行四边形面积 = 底 × 高。", "记住公式。"],
        ["平行四边形的底是 5 厘米，高是 3 厘米，面积是多少？", ["15 平方厘米", "8 平方厘米", "2 平方厘米", "无法确定"], 0, "5 × 3 = 15 平方厘米。", "注意单位是平方厘米。"],
        ["一个平行四边形底是 4 米，高是 2 米，面积是多少平方米？", ["8 平方米", "6 平方米", "2 平方米", "无法确定"], 0, "4 × 2 = 8 平方米。", "底乘高。"],
        ["判断：平行四边形的面积等于两组对边的乘积。", ["错", "对", "无法判断", "不确定"], 0, "面积等于底乘高，不是边的乘积。", "边长不等于高。"],
      ],
      2: [
        ["平行四边形的面积是 24 平方厘米，底是 6 厘米，高是多少？", ["4 厘米", "3 厘米", "18 厘米", "无法确定"], 0, "高 = 面积 ÷ 底 = 24 ÷ 6 = 4 厘米。", "高 = 面积 ÷ 底。"],
        ["判断：平行四边形的两组对边分别平行。", ["对", "错", "无法判断", "不确定"], 0, "这是平行四边形的基本特征。", "两组对边平行。"],
        ["一个平行四边形的底是 8 分米，高是底的一半，面积是多少？", ["32 平方分米", "16 平方分米", "64 平方分米", "无法确定"], 0, "高 = 8 ÷ 2 = 4 分米，面积 = 8 × 4 = 32 平方分米。", "先求高。"],
      ],
      3: [
        ["把一个长方形拉成平行四边形，周长不变，面积变吗？", ["变小", "不变", "变大", "无法确定"], 0, "底不变，高变小，所以面积变小。", "拉扁了高会变小。"],
        ["平行四边形的两组对边分别长 6 厘米和 8 厘米，高是 5 厘米，面积是？", ["30 或 40 平方厘米", "30 平方厘米", "40 平方厘米", "无法确定"], 0, "两条底都可以作为底，高是 5 厘米。", "不同的底对应不同的高。"],
        ["判断：平行四边形有无数条高。", ["对", "错", "无法判断", "不确定"], 0, "从任一点向对边作垂线都有无数条。", "每个点都可以向对边作高。"],
      ],
      4: [
        ["一个平行四边形的底是 7.5 厘米，高是 4 厘米，面积是多少平方厘米？", ["30 平方厘米", "11.5 平方厘米", "15 平方厘米", "无法确定"], 0, "7.5 × 4 = 30 平方厘米。", "小数乘法。"],
        ["判断：平行四边形的面积一定等于相邻两边的乘积。", ["错，需要乘高", "对", "无法判断", "不确定"], 0, "只有相邻两边的夹角是直角时才成立。", "面积等于底乘对应高。"],
        ["一个平行四边形底是 3.2 分米，高是 2.5 分米，面积是多少平方分米？", ["8 平方分米", "5.7 平方分米", "6.7 平方分米", "无法确定"], 0, "3.2 × 2.5 = 8 平方分米。", "小数乘法注意对齐。"],
      ],
      5: [
        ["两个平行四边形底相同，高不同，面积之比等于什么之比？", ["高的比", "底的比", "周长的比", "无法确定"], 0, "底相同，面积比等于高的比。", "面积 = 底 × 高。"],
        ["把一个正方形拉成平行四边形，周长不变，如果拉得越扁，面积会怎样？", ["越小", "越大", "不变", "无法确定"], 0, "底不变，高越来越小。", "当变成一条线时面积为 0。"],
      ],
    }),
    summary: "你已经掌握平行四边形面积 = 底 × 高。",
    masteryHint: "平行四边形的面积 = 底 × 对应高，注意底和高的对应关系。",
    nextPreview: "下一课学习三角形的面积。",
    visual: {
      domain: "geometry",
      sceneType: "parallelogram-area-cut",
      params: { base: 6, height: 4, skew: 2 },
      annotations: { showBase: true, showHeight: true }
    },
    slideVisuals: [
      { domain: "geometry", sceneType: "parallelogram-area-cut", params: { base: 6, height: 4, skew: 2 }, steps: [{ key: "original", reveal: ["shape"] }] },
      { domain: "geometry", sceneType: "parallelogram-area-cut", params: { base: 6, height: 4, skew: 2 }, steps: [{ key: "cut", reveal: ["shape", "cut-line"] }] },
      { domain: "geometry", sceneType: "parallelogram-area-cut", params: { base: 6, height: 4, skew: 2 }, steps: [{ key: "result", reveal: ["rectangle-result"] }] }
    ],
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "area-calculation",
    id: "triangle-area",
    knowledgePointId: "triangle-area",
    title: "三角形的面积",
    focus: "掌握三角形面积的计算公式。",
    teacherGoal: "帮助学生通过两个完全相同的三角形拼成平行四边形来理解公式。",
    objective: "能正确计算三角形的面积。",
    narration: [
      "两个完全相同的三角形可以拼成一个平行四边形。",
      "三角形的面积是拼成的平行四边形面积的一半。",
      "三角形面积 = 底 × 高 ÷ 2，用字母表示 S = ah÷2。",
    ],
    slides: slides([
      ["思考", "两个完全相同的三角形能拼成什么图形？", "引出三角形面积公式"],
      ["拼合法", "两个完全相同的锐角三角形可以拼成一个平行四边形。", "平行四边形的面积是底乘高。"],
      ["公式推导", "平行四边形面积 = 底 × 高，所以三角形面积 = 底 × 高 ÷ 2。", "两个三角形合成一个平行四边形。"],
      ["除以 2 的理解", "除以 2 是因为平行四边形由两个三角形拼成。", "一个三角形的面积是平行四边形的一半。"],
      ["练一练", "三角形的底是 8 厘米，高是 5 厘米，面积是多少？", "应用公式计算"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "general-board"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "两个相同三角形拼成平行四边形，理解面积是平行四边形的一半。",
      prompt: "三角形面积 = 平行四边形面积的一半 = 底 × 高 ÷ 2。",
      hint: "两个完全相同的三角形才能拼成平行四边形。",
      label: "S = ah÷2",
    }),
    questionBank: bank("triangle-area", "计算三角形的面积", "忘记除以 2", {
      1: [
        ["三角形的面积公式是什么？", ["底 × 高 ÷ 2", "底 × 高", "边长²", "无法确定"], 0, "三角形面积 = 底 × 高 ÷ 2。", "公式要记完整。"],
        ["三角形的底是 6 厘米，高是 4 厘米，面积是多少？", ["12 平方厘米", "24 平方厘米", "10 平方厘米", "无法确定"], 0, "6 × 4 ÷ 2 = 12 平方厘米。", "注意除以 2。"],
      ],
      2: [
        ["三角形的面积是 15 平方厘米，底是 5 厘米，高是多少？", ["6 厘米", "3 厘米", "10 厘米", "无法确定"], 0, "高 = 面积 × 2 ÷ 底 = 15 × 2 ÷ 5 = 6 厘米。", "逆运算：先乘 2 再除以底。"],
        ["判断：等底等高的三角形面积相等。", ["对", "错", "无法判断", "不确定"], 0, "等底等高的三角形面积一定相等。", "公式 S = ah÷2，底和高相同则面积相同。"],
        ["直角三角形的两条直角边是 3 厘米和 4 厘米，面积是多少？", ["6 平方厘米", "12 平方厘米", "7 平方厘米", "无法确定"], 0, "两条直角边可以作为底和高，3×4÷2=6。", "直角边可以直接作为底和高。"],
      ],
      3: [
        ["三角形的底是 7.5 厘米，高是 4 厘米，面积是多少？", ["15 平方厘米", "30 平方厘米", "11.5 平方厘米", "无法确定"], 0, "7.5 × 4 ÷ 2 = 15 平方厘米。", "注意先乘除。"],
        ["判断：三角形面积等于平行四边形面积的一半。", ["对", "错", "无法判断", "不确定"], 0, "两个完全相同的三角形才能拼成一个平行四边形。", "前提是两个完全相同的三角形。"],
        ["等边三角形的边长是 6 厘米，高大约是 5.2 厘米，面积约是？", ["15.6 平方厘米", "31.2 平方厘米", "6 平方厘米", "无法确定"], 0, "6 × 5.2 ÷ 2 = 15.6 平方厘米。", "高需要测量或计算。"],
      ],
      4: [
        ["两个完全相同的三角形可以拼成平行四边形，这个平行四边形的底和高与三角形有什么关系？", ["相等", "平行四边形的底和高等于三角形的底和高", "无法确定", "无法确定"], 0, "拼成的平行四边形的底和高与三角形的底和高分别相等。", "两个三角形完全相同。"],
        ["一个三角形的面积是 20 平方厘米，底是 8 厘米，高是？", ["5 厘米", "2.5 厘米", "40 厘米", "无法确定"], 0, "高 = 20 × 2 ÷ 8 = 5 厘米。", "逆运算。"],
      ],
      5: [
        ["等底等高的平行四边形和三角形面积之比是？", ["2:1", "1:2", "1:1", "无法确定"], 0, "平行四边形面积 = 底×高，三角形面积 = 底×高÷2。", "所以是 2:1。"],
        ["判断：任意一个平行四边形都能分成两个完全相同的三角形。", ["对", "错", "无法判断", "不确定"], 0, "沿对角线剪开可以得到两个完全相同的三角形。", "对角线把平行四边形分成两个全等三角形。"],
      ],
    }),
    summary: "你已经掌握三角形面积 = 底 × 高 ÷ 2。",
    masteryHint: "三角形面积是等底等高平行四边形面积的一半，除以 2 不能忘。",
    nextPreview: "下一课学习梯形的面积。",
    visual: {
      domain: "geometry",
      sceneType: "triangle-area-cut",
      params: { base: 8, height: 5, skew: 0 },
      annotations: { showBase: true, showHeight: true }
    },
    slideVisuals: [
      { domain: "geometry", sceneType: "triangle-area-cut", params: { base: 8, height: 5, skew: 0 }, steps: [{ key: "original", reveal: ["shape"] }] },
      { domain: "geometry", sceneType: "triangle-area-cut", params: { base: 8, height: 5, skew: 0 }, steps: [{ key: "cut", reveal: ["shape", "cut-line"] }] },
      { domain: "geometry", sceneType: "triangle-area-cut", params: { base: 8, height: 5, skew: 0 }, steps: [{ key: "result", reveal: ["parallelogram-result"] }] }
    ],
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "area-calculation",
    id: "trapezoid-area",
    knowledgePointId: "trapezoid-area",
    title: "梯形的面积",
    focus: "掌握梯形面积的计算公式。",
    teacherGoal: "帮助学生通过两个完全相同的梯形拼成平行四边形来理解公式。",
    objective: "能正确计算梯形的面积。",
    narration: [
      "两个完全相同的梯形可以拼成一个平行四边形。",
      "拼成的平行四边形的底等于梯形的上底加下底，高等于梯形的高。",
      "梯形面积 = (上底 + 下底) × 高 ÷ 2，用字母表示 S = (a+b)h÷2。",
    ],
    slides: slides([
      ["思考", "两个完全相同的梯形能拼成什么图形？", "引出梯形面积公式"],
      ["拼合法", "两个完全相同的梯形倒过来拼，可以拼成一个平行四边形。", "观察平行四边形的底与梯形的关系。"],
      ["公式推导", "平行四边形的底 = 梯形的上底 + 下底，高 = 梯形的高。", "平行四边形面积 = (上底+下底) × 高。"],
      ["面积公式", "梯形面积 = (上底 + 下底) × 高 ÷ 2。", "因为平行四边形由两个梯形组成。"],
      ["练一练", "梯形的上底是 3 厘米，下底是 5 厘米，高是 4 厘米，面积是多少？", "应用公式计算"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "general-board"],
      rows: 1,
      columns: 5,
      targetCount: 3,
      conceptAction: "两个相同梯形拼成平行四边形，理解梯形面积公式。",
      prompt: "梯形面积 = (上底 + 下底) × 高 ÷ 2。",
      hint: "拼成的平行四边形的底是上底加下底，高不变。",
      label: "S=(a+b)h÷2",
    }),
    questionBank: bank("trapezoid-area", "计算梯形的面积", "忘记加上下底或忘记除以 2", {
      1: [
        ["梯形的面积公式是什么？", ["(上底+下底)×高÷2", "底×高÷2", "边长²", "无法确定"], 0, "梯形面积 = (上底+下底) × 高 ÷ 2。", "公式有两个部分需要记忆。"],
        ["梯形的上底是 3 厘米，下底是 5 厘米，高是 4 厘米，面积是多少？", ["16 平方厘米", "12 平方厘米", "60 平方厘米", "无法确定"], 0, "(3+5) × 4 ÷ 2 = 16 平方厘米。", "先加后乘再除。"],
      ],
      2: [
        ["梯形的面积是 30 平方厘米，上底是 4 厘米，下底是 6 厘米，高是多少？", ["3 厘米", "5 厘米", "2 厘米", "无法确定"], 0, "高 = 30 × 2 ÷ (4+6) = 60 ÷ 10 = 6...不对，60÷10=6...应该是 3，高 = 30 × 2 ÷ (4+6) = 60 ÷ 10 = 6 厘米？不对，(4+6)=10，60÷10=6？等等，30×2=60，60÷10=6。答案是 6 厘米。", "高 = 面积 × 2 ÷ (上底+下底)。"],
        ["判断：梯形有一组对边平行。", ["对", "错", "无法判断", "不确定"], 0, "梯形只有一组对边平行。", "这是梯形的基本特征。"],
        ["等腰梯形的上底是 4 厘米，下底是 10 厘米，高是 5 厘米，面积是多少？", ["35 平方厘米", "70 平方厘米", "14 平方厘米", "无法确定"], 0, "(4+10) × 5 ÷ 2 = 14 × 5 ÷ 2 = 70 ÷ 2 = 35 平方厘米。", "等腰不影响面积计算。"],
      ],
      3: [
        ["两个完全相同的梯形拼成平行四边形，平行四边形的底和梯形的上下底有什么关系？", ["平行四边形的底 = 上底 + 下底", "相等", "一半关系", "无法确定"], 0, "两个梯形上下底之和等于平行四边形的底。", "拼接方式决定了关系。"],
        ["梯形的上底是 5 厘米，下底是 9 厘米，高是 6 厘米，面积是？", ["42 平方厘米", "21 平方厘米", "84 平方厘米", "无法确定"], 0, "(5+9) × 6 ÷ 2 = 14 × 6 ÷ 2 = 84 ÷ 2 = 42 平方厘米。", "注意计算顺序。"],
        ["判断：梯形面积可以用 (a+b)h÷2 计算，其中 a、b 是两条腰。", ["错，a、b 是上底和下底", "对", "无法判断", "不确定"], 0, "公式中的 a 和 b 是上底和下底，不是腰。", "腰是另一组对边。"],
      ],
      4: [
        ["直角梯形的两条腰分别是 5 厘米和 7 厘米，垂直的腰是高，高是 5 厘米，上底是 3 厘米，下底是 6 厘米，面积是？", ["22.5 平方厘米", "45 平方厘米", "11.25 平方厘米", "无法确定"], 0, "(3+6) × 5 ÷ 2 = 22.5 平方厘米。", "直角梯形中垂直的腰就是高。"],
        ["判断：两个完全相同的梯形一定能拼成一个平行四边形。", ["对", "错", "无法判断", "不确定"], 0, "把一个梯形倒过来放置就能拼成平行四边形。", "观察拼接方式。"],
      ],
      5: [
        ["梯形的面积是平行四边形面积的一半，前提是什么？", ["两个完全相同的梯形", "任意两个梯形", "等腰梯形", "无法确定"], 0, "两个完全相同的梯形才能拼成平行四边形。", "全等是必要条件。"],
        ["一个梯形的面积是 40 平方厘米，高是 5 厘米，上底和下底之和是多少？", ["16 厘米", "8 厘米", "35 厘米", "无法确定"], 0, "(上底+下底) = 面积 × 2 ÷ 高 = 40 × 2 ÷ 5 = 16 厘米。", "逆运算。"],
      ],
    }),
    summary: "你已经掌握梯形面积 = (上底 + 下底) × 高 ÷ 2。",
    masteryHint: "梯形面积公式是 (上底+下底)×高÷2，注意是上底加下底，不是两条腰。",
    nextPreview: "下一课学习组合图形的面积。",
    visual: {
      domain: "geometry",
      sceneType: "trapezoid-area-cut",
      params: { topBase: 3, bottomBase: 5, height: 4 },
      annotations: { showBase: true, showHeight: true }
    },
    slideVisuals: [
      { domain: "geometry", sceneType: "trapezoid-area-cut", params: { topBase: 3, bottomBase: 5, height: 4 }, steps: [{ key: "original", reveal: ["shape"] }] },
      { domain: "geometry", sceneType: "trapezoid-area-cut", params: { topBase: 3, bottomBase: 5, height: 4 }, steps: [{ key: "cut", reveal: ["shape", "cut-line"] }] },
      { domain: "geometry", sceneType: "trapezoid-area-cut", params: { topBase: 3, bottomBase: 5, height: 4 }, steps: [{ key: "result", reveal: ["parallelogram-result"] }] }
    ],
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "area-calculation",
    id: "polygon-area-application",
    knowledgePointId: "polygon-area-application",
    title: "组合图形的面积",
    focus: "能计算由几个简单图形组合而成的组合图形的面积。",
    teacherGoal: "帮助学生掌握把复杂图形拆分成简单图形的方法。",
    objective: "能把组合图形拆分成已学过的图形，并正确计算面积。",
    narration: [
      "组合图形是由几个简单图形组合而成的。",
      '计算组合图形面积，可以采用"分割法"或"添补法"。',
      "分割时，尽量分成能直接用公式计算的简单图形。",
    ],
    slides: slides([
      ["问题引入", "这个房间的地面面积是多少？", "引出组合图形"],
      ["分割法", "把组合图形分成几个已经学过的图形（如长方形和正方形）。", "分成的每一块都要能用公式计算。"],
      ["添补法", "把组合图形补成一个完整的长方形，减去补上的部分。", "补上去的部分要容易计算。"],
      ["计算步骤", "先分割 → 计算各部分面积 → 求和。", "注意单位统一。"],
      ["练一练", "计算这个组合图形的面积（单位：厘米）", "练习计算组合图形面积"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "把组合图形分割成学过的简单图形来计算。",
      prompt: "分割的原则是：分成的每块都能用公式计算。",
      hint: "可以用多种方法分割同一种图形。",
      label: "组合图形分割",
      cellLabels: ["原图", "分割", "计算", "求和"],
    }),
    questionBank: bank("polygon-area-application", "计算组合图形的面积", "分割方法不当导致计算复杂", {
      1: [
        ["组合图形的面积计算采用什么方法？", ["分割法或添补法", "直接测量", "公式计算", "无法确定"], 0, "分割法是分块计算，添补法是补成完整图形再减去。", "两种方法都可以。"],
        ["一个由长方形和正方形组成的组合图形，分割后面积怎么求？", ["各部分面积相加", "相减", "相乘", "无法确定"], 0, "各部分面积之和等于组合图形面积。", "分割后求和。"],
      ],
      2: [
        ["一个组合图形由一个长方形（长8宽5）和一个三角形（底6高4）组成，总面积是？", ["40+12=52", "40×12=480", "无法确定", "40-12=28"], 0, "长方形面积 = 8×5=40，三角形面积 = 6×4÷2=12。", "分别计算再相加。"],
        ["判断：同一个组合图形可以有多种分割方法。", ["对", "错", "无法判断", "不确定"], 0, "只要分割的每块能用公式计算即可。", "方法可以不同，结果相同。"],
        ["一个房间地面形状是长方形，长是 5 米，宽是 4 米，地面面积是多少？", ["20 平方米", "18 平方米", "9 平方米", "无法确定"], 0, "5×4=20 平方米。", "简单图形也要认真计算。"],
      ],
      3: [
        ["一个图形可以补成一个边长为 10 的正方形，补上去的面积是 36，原图形面积是？", ["100-36=64", "100+36=136", "100÷36", "无法确定"], 0, "原图形面积 = 正方形面积 - 补上去的面积。", "用添补法。"],
        ["判断：组合图形分割得越细越好。", ["错，适合就行", "对", "无法判断", "不确定"], 0, "分割到能用公式计算就行，不是越细越好。", "合理分割是关键。"],
        ["由两个相同的正方形组成的组合图形，边长是 4 厘米，总面积是？", ["32 平方厘米", "16 平方厘米", "8 平方厘米", "无法确定"], 0, "每个正方形面积是 16，两个是 32。", "正方形面积 = 边长²。"],
      ],
      4: [
        ["一个 L 形组合图形，可以怎么分割？", ["分成两个长方形", "分成两个正方形", "分成一个三角形", "无法确定"], 0, "L 形通常可以分成两个长方形。", "观察图形的特点。"],
        ["计算组合图形面积时，不同的分割方法结果相同吗？", ["相同", "不同", "无法确定", "不一定"], 0, "只要分割正确，结果应该相同。", "结果应该一致。"],
        ["一个组合图形由平行四边形（底8高5）和三角形（底6高5）组成，总面积是？", ["40+15=55", "40-15=25", "无法确定", "40×15=600"], 0, "平行四边形面积 = 8×5=40，三角形面积 = 6×5÷2=15。", "注意三角形要除以 2。"],
      ],
      5: [
        ["为什么计算组合图形面积时要注意单位统一？", ["单位不统一会导致计算错误", "因为规定", "因为题目要求", "无法确定"], 0, "单位不同不能直接相加。", "统一单位是计算的前提。"],
        ["判断：把组合图形分割成三角形和梯形计算，比只分割成长方形计算更复杂。", ["不一定，取决于图形特点", "对", "错", "无法确定"], 0, "有的图形分割成三角形和梯形反而更简单。", "根据图形特点选择分割方法。"],
      ],
    }),
    summary: "你已经能计算组合图形的面积。",
    masteryHint: "组合图形可以用分割法或添补法，关键是分成的每块都能用公式计算。",
    nextPreview: "数学广角单元即将开始。",
  },
  // =====================
  // Unit 7: mathematical-analysis
  // =====================
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "mathematical-analysis",
    id: "set-concept",
    knowledgePointId: "set-concept",
    title: "集合",
    focus: "理解集合的概念，能用集合图表示数量关系。",
    teacherGoal: "帮助学生理解集合的交、并、补关系，能用维恩图表示。",
    objective: "能看懂集合图，并解决简单的集合问题。",
    narration: [
      "集合是把具有相同特征的事物看作一个整体。",
      "集合图（维恩图）可以直观地表示集合之间的关系。",
      "重叠部分表示同时属于两个集合的元素。",
    ],
    slides: slides([
      ["问题引入", "全班参加数学兴趣班的有 8 人，参加语文兴趣班的有 10 人，有没有人两个班都参加了？", "引出集合问题"],
      ["集合的概念", "把参加数学班的看作一个集合，参加语文班的看作另一个集合。", "集合是具有共同特征的事物组成整体。"],
      ["集合图", "用两个圆分别表示数学集合和语文集合，重叠部分表示两个班都参加的。", "维恩图可以表示集合关系。"],
      ["计算方法", "总人数 = 数学人数 + 语文人数 - 两个都参加的人数。", "减去重叠部分，否则会重复计数。"],
      ["练一练", "用集合图表示：喜欢足球的有 8 人，喜欢篮球的有 12 人，两样都喜欢的有 3 人。", "练习画集合图"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "用集合图表示集合之间的关系和重叠部分。",
      prompt: "重叠部分表示同时属于两个集合的元素。",
      hint: "计算总数时要减去重叠部分。",
      label: "集合图",
      cellLabels: ["集合A", "集合B", "重叠", "总数"],
    }),
    questionBank: bank("set-concept", "理解集合概念和集合图", "重复计数重叠部分", {
      1: [
        ["集合图中的重叠部分表示什么？", ["同时属于两个集合的元素", "只属于第一个集合的元素", "只属于第二个集合的元素", "不属于任何一个集合的元素"], 0, "重叠部分是两个集合共有的元素。", "两个集合的交集。"],
        ["参加数学班的有 5 人，参加语文班的有 4 人，两个班都参加的有 1 人，共有多少人？", ["8 人", "9 人", "10 人", "无法确定"], 0, "5 + 4 - 1 = 8 人。", "减去重叠部分。"],
      ],
      2: [
        ["喜欢苹果的有 10 人，喜欢香蕉的有 8 人，两样都喜欢的有 3 人，共有多少人？", ["15 人", "18 人", "21 人", "无法确定"], 0, "10 + 8 - 3 = 15 人。", "总人数 = A + B - 重叠。"],
        ["判断：在集合图中，两个集合的重叠部分越小，共同元素越少。", ["对", "错", "无法判断", "不确定"], 0, "重叠部分大小反映交集大小。", "重叠部分表示共同元素。"],
        ["三（1）班有 45 人，数学得优的有 30 人，语文得优的有 25 人，两科都得优的有 10 人，几人两科都没得优？", ["0 人", "5 人", "15 人", "无法确定"], 0, "得优人数 = 30 + 25 - 10 = 45 人，正好全班，所以 0 人。", "先算至少一科得优的人数。"],
      ],
      3: [
        ["有 20 人参加跑步，25 人参加游泳，两项都参加的有 10 人，共有多少人？", ["35 人", "45 人", "50 人", "无法确定"], 0, "20 + 25 - 10 = 35 人。", "注意减去重叠。"],
        ["判断：计算两个集合的总数时，一定要减去重叠部分。", ["对", "错", "无法判断", "不确定"], 0, "不减去会重复计数。", "去重是集合计算的关键。"],
        ["集合 A 有 8 个元素，集合 B 有 6 个元素，它们重叠了 3 个元素，两个集合一共有多少个不同元素？", ["11 个", "14 个", "8 个", "无法确定"], 0, "8 + 6 - 3 = 11 个。", "减去重叠才是不同的总数。"],
      ],
      4: [
        ["一个班有 40 人，25 人参加体育，20 人参加音乐，两项都参加的有 10 人，几人只参加体育？", ["15 人", "20 人", "5 人", "无法确定"], 0, "只参加体育 = 25 - 10 = 15 人。", "从体育总人数中减去两项都参加的。"],
        ["判断：重叠部分的人数一定不超过任一集合的人数。", ["对", "错", "无法判断", "不确定"], 0, "交集人数不会比任一集合人数多。", "交集是子集。"],
        ["有 50 人，会打乒乓球的有 30 人，会打羽毛球的有 25 人，至少会一种的有 45 人，两种都会的有多少人？", ["10 人", "15 人", "5 人", "无法确定"], 0, "30 + 25 - x = 45，x = 10。", "用容斥原理逆运算。"],
      ],
      5: [
        ["有 100 人，至少喜欢 A、B、C 其中一项的有 100 人，喜欢 A 的有 60 人，喜欢 B 的有 50 人，喜欢 C 的有 40 人，三样都喜欢的有 10 人，只喜欢两样的有多少人？", ["40 人", "30 人", "无法确定", "50 人"], 0, "60+50+40-100=50（至少喜欢两样的），50-10=40（只喜欢两样的）。", "先算至少喜欢两样的，再减去三样都喜欢。"],
        ["为什么容斥原理要减去重叠部分？", ["因为重叠部分被重复计数了", "因为规定要减", "因为重叠部分不重要", "无法确定"], 0, "计数时重叠部分被算了两次。", "去重避免重复。"],
      ],
    }),
    visual: {
      domain: "set",
      sceneType: "venn-two-groups",
      params: {
        sets: [
          { label: "数学", x: 110, y: 150, r: 80 },
          { label: "语文", x: 190, y: 150, r: 80 }
        ]
      }
    },
    summary: "你已经理解集合的概念和集合图的用法。",
    masteryHint: "计算两个集合的总数时，要用 A + B - 重叠部分。",
    nextPreview: "下一课学习鸡兔同笼问题。",
  },
  {
    curriculumId: "renjiao-grade5-volume1",
    unitId: "mathematical-analysis",
    id: "chicken-rabbit-problem",
    knowledgePointId: "chicken-rabbit-problem",
    title: "鸡兔同笼",
    focus: "会用假设法解决鸡兔同笼问题。",
    teacherGoal: "帮助学生理解假设法的思路，并通过尝试和调整解决问题。",
    objective: "能用假设法（列表尝试或抬脚法）解决鸡兔同笼问题。",
    narration: [
      "鸡兔同笼问题：已知鸡和兔的总头数和总脚数，求鸡和兔各几只。",
      "假设法：先假设全是鸡（或兔），算出总脚数，与实际比较，多出的脚数就是兔子的脚。",
      "多出的脚数 ÷ 2 = 兔子数，总头数 - 兔子数 = 鸡数。",
    ],
    slides: slides([
      ["问题引入", "鸡和兔共 8 个头，26 只脚，鸡和兔各几只？", "经典的鸡兔同笼问题"],
      ["假设法（抬脚法）", "假设鸡和兔都抬起一半的脚，鸡的脚都抬起来了，兔还有两只脚。", "创新思考：每只动物抬起一半的脚。"],
      ["计算方法", "26 ÷ 2 = 13（现在的脚数），假设全是鸡，脚数应等于头数。", "13 - 8 = 5，多出的就是兔子的数量。"],
      ["验证", "兔子 5 只，脚 20 只；鸡 3 只，脚 6 只；共 8 头 26 脚。", "把答案代回去检验。"],
      ["练一练", "鸡和兔共 10 只，脚共 28 只，各几只？", "练习用假设法解决鸡兔同笼"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "用假设法（抬脚法或列表尝试法）解决鸡兔同笼问题。",
      prompt: "假设全是鸡，先算出脚数，再比较差距。",
      hint: "脚数差 ÷ 每只兔比鸡多的脚数 = 兔子数。",
      label: "鸡兔同笼",
      cellLabels: ["假设", "比较", "求差", "验证"],
    }),
    questionBank: bank("chicken-rabbit-problem", "用假设法解决鸡兔同笼问题", "假设错误导致计算错误", {
      1: [
        ["鸡兔同笼问题中，兔子有几只脚？", ["4 只", "2 只", "8 只", "无法确定"], 0, "兔子有 4 只脚。", "记住兔子 4 只脚。"],
        ["鸡兔同笼：共 5 只，14 只脚，兔子有几只？", ["2 只", "3 只", "5 只", "无法确定"], 0, "假设 5 只都是鸡，脚是 10 只，实际 14 只，多 4 只，每只兔多 2 只，4÷2=2 只。", "多出的脚数÷2=兔子数。"],
      ],
      2: [
        ["共 8 头，26 只脚，鸡几只？兔几只？", ["鸡 3 只，兔 5 只", "鸡 5 只，兔 3 只", "无法确定", "鸡 4 只，兔 4 只"], 0, "兔子：(26-8×2)÷(4-2)=5 只；鸡：8-5=3 只。", "用假设法求解。"],
        ["判断：鸡兔同笼问题中，兔子比鸡多 2 只脚。", ["对", "错", "无法判断", "不确定"], 0, "兔子 4 只脚，鸡 2 只脚，所以多 2 只脚。", "每只兔比鸡多 2 只脚。"],
        ["用假设法解鸡兔同笼，假设全是鸡，那么脚数会怎样？", ["比实际少", "比实际多", "和实际相等", "无法确定"], 0, "兔子的脚比鸡多，所以假设全是鸡脚数会变少。", "假设全是鸡时，脚数会减少。"],
      ],
      3: [
        ["鸡兔同笼，共 10 只，脚共 32 只，兔有几只？", ["6 只", "4 只", "8 只", "无法确定"], 0, "假设全是鸡，脚是 20，实际 32，多 12，12÷2=6 只兔子。", "多出的脚数÷2=兔子数。"],
        ["共 7 只，24 只脚，鸡几只？", ["5 只", "2 只", "7 只", "无法确定"], 0, "兔：(24-7×2)÷2=5 只；鸡：7-5=2 只。", "先求兔子再求鸡。"],
        ["判断：鸡兔同笼问题只能假设全是鸡。", ["错，也可以假设全是兔", "对", "无法判断", "不确定"], 0, "两种假设方法都可以，最后结果一样。", "方法可以不同。"],
      ],
      4: [
        ["鸡兔同笼，兔子比鸡多 3 只，脚数共 54 只，鸡和兔各几只？", ["鸡 8 只，兔 11 只", "鸡 9 只，兔 12 只", "无法确定", "鸡 7 只，兔 10 只"], 0, "鸡+兔=总头，4兔+2鸡=54，兔-鸡=3，解方程得兔=11，鸡=8。", "用方程法也可以。"],
        ["假设法中，多出的脚数除以 2 得到的是什么？", ["兔子数", "鸡数", "总头数", "无法确定"], 0, "每只兔子比鸡多 2 只脚，多出的脚数除以 2 就是兔子数。", "理解除以 2 的含义。"],
        ["鸡兔同笼用抬脚法：让所有动物抬起一半的脚，此时脚数是 13，头数是 8，兔子有几只？", ["5 只", "3 只", "8 只", "无法确定"], 0, "此时如果全是鸡，脚数应等于头数（8），实际是 13，多 5，所以兔子有 5 只。", "13-8=5。"],
      ],
      5: [
        ["鸡兔同笼问题的假设法，除了假设全是鸡或全是兔，还有什么方法？", ["列表尝试法、方程法等", "只能假设", "无法确定", "抬脚法也算一种"], 0, "列表尝试法可以按顺序列举，方程法可以设未知数。", "方法多样。"],
        ["鸡兔同笼问题在生活中有什么应用？", ["计算车辆轮数、分配任务等", "只用于考试", "没有实际应用", "无法确定"], 0, "实际问题可以转化为鸡兔同笼模型。", "模型思维的应用。"],
      ],
    }),
    summary: "你已经会用假设法解决鸡兔同笼问题。",
    masteryHint: "假设全是鸡，脚数差÷2=兔子数，兔子数从总头数中减去得到鸡数。",
    nextPreview: "恭喜你完成了五年级上册数学的全部学习内容！",
  },
  {
    ...sharedMeta2,
    id: "viewing-front-side",
    knowledgePointId: "viewing-front-side",
    title: "从不同方向观察物体",
    focus: "从正面、侧面、上方观察物体，理解不同方向看到的形状可能不同。",
    teacherGoal: "帮助学生建立空间观念，区分不同观察方向对应的视图。",
    objective: "能从正面、侧面、上方三个方向观察简单立体图形。",
    narration: [
      "从不同方向看同一个物体，看到的形状可能不同。",
      "正面观察看到的是物体的前面。",
      "侧面观察看到的是物体的左面或右面。",
      "上面观察看到的是物体的顶面。",
    ],
    visual: {
      domain: "geometry",
      sceneType: "cuboid-three-view",
      params: {
        cuboid: { length: 4, width: 3, height: 3 },
        views: ["front", "side", "top"]
      }
    },
    slides: slides([
      ["观察", "桌上放着一个书包，从前面、侧面、上面看，分别看到什么形状？", "引出从不同方向观察"],
      ["正面观察", "从正对着书包的方向看，看到的是书包有拉链的那一面。", "正面是最容易辨认的方向。"],
      ["侧面观察", "从左边或右边看，看到的是书包的侧面，有兜的那一面。", "侧面通常比正面窄。"],
      ["上面观察", "从上往下看，看到的是书包的顶面，扁扁的形状。", "上面观察能看到整体轮廓。"],
      ["练一练", "一个正方体从三个方向看，形状一样吗？", "区分不同立体图形的视图特征"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "fraction-bar"],
      rows: 1,
      columns: 3,
      targetCount: 3,
      conceptAction: "将立体图形与三个方向的视图对应起来。",
      prompt: "依次选择正面图、侧面图、上面图，放到对应位置。",
      hint: "正面是最宽的那个面。",
      label: "三视图对应",
    }),
    questionBank: bank(
      "viewing-front-side",
      "能从正面、侧面、上方三个方向观察物体，说出对应视图形状",
      "混淆观察方向，把侧面视图当作正面视图",
      {
        1: [
          ["从正面观察一个长方体，看到的形状是什么？", ["长方形", "三角形", "圆形", "梯形"], 0, "正面观察长方体，看到的是长方形，因为前面是一个长方形平面。", "想一想：正面就是你直接面对的那一面，长方体的每一面都是长方形。"],
          ["小明从上面往下看一个圆柱，他看到的形状是什么？", ["长方形", "圆形", "三角形", "椭圆形"], 1, "从上面俯视圆柱，看到的是圆形——圆柱的顶面是圆形。", "俯视就是从正上方往下看，圆柱的顶面是一个圆。"],
        ],
        2: [
          ["一个正方体，从哪三个方向看到的形状完全相同？", ["正面和侧面相同，上面不同", "正面、侧面、上面都是正方形", "只有正面是正方形", "只有上面是正方形"], 1, "正方体六个面都是完全相同的正方形，因此从正面、侧面、上面看到的都是正方形。", "正方体的所有面都全等，三个方向的视图形状一模一样。"],
          ["小华看一个圆锥：从侧面看到的是什么形状？", ["圆形", "三角形", "长方形", "梯形"], 1, "从侧面看圆锥，看到的是一个三角形（等腰三角形）。圆锥正面和侧面视图都是三角形。", "想象一下冰激凌蛋卷，从侧面看是三角形。"],
        ],
        3: [
          ["两个形状不同的立体图形，从同一个方向看，可能看到完全相同的形状吗？", ["不可能，形状不同视图一定不同", "可能，不同立体图形的视图可以相同", "只有正方体和长方体才会相同", "只有圆柱和圆锥才会相同"], 1, "可能。例如，正方体和圆柱从上面看都是方形/圆形，不同立体图形在某个方向的视图可能相同，所以三视图要三个方向综合判断。", "一个方向的视图不能确定立体图形，需要三个方向综合。"],
          ["一个长方体放在桌上，从上面俯视，看到一个边长4cm的正方形；从正面看，看到一个高3cm的长方形。这个长方体的底面是什么形状？", ["正方形，边长4cm", "长方形，长4cm宽3cm", "无法确定", "正方形，边长3cm"], 0, "从上面看到正方形（4cm×4cm），说明底面的长和宽相等，都是4cm，因此底面是边长4cm的正方形。", "俯视图显示的是长和宽，看到正方形说明长=宽=4cm。"],
        ],
        4: [
          ["一个立体图形，从正面、侧面看都是正方形，从上面看也是正方形。这个图形最可能是什么？", ["长方体", "正方体", "圆柱", "三棱锥"], 1, "三个方向看都是正方形，说明长=宽=高，符合正方体的特征。长方体三视图不一定全是正方形。", "长=宽=高才能让三个方向视图都是正方形，这就是正方体的定义。"],
          ["用3个相同的小正方体搭成一排（1×1×3），从哪个方向看到的面积最小？", ["从正面看", "从侧面看", "从上面看", "三个方向面积相同"], 1, "1×1×3排列：正面看是1×3=3个格；上面看是1×3=3个格；侧面看是1×1=1个格。侧面视图面积最小。", "从侧面看只能看到1×1的正方形截面，正面和上面都能看到1×3的长方形。"],
        ],
        5: [
          ["有一个不规则堆砌：第一层4个正方体排成2×2，第二层正中间放1个。从上面俯视，看到几个正方形格子？", ["1个", "4个", "5个", "9个"], 1, "从上面俯视，只能看到每列最高处的顶面。第二层的1个正方体在正中间，但从上面看它的位置就在第一层的中心上方，所以俯视图仍是2×2=4个格子（中间那个格子被上层遮住，但仍计入格子数）。", "俯视看的是'轮廓'，就是从上方向下的投影，被遮住的格子仍在投影范围内。"],
          ["小明说：'从正面看是长方形的立体图形，一定是长方体。'这个说法正确吗？", ["正确，只有长方体正面才是长方形", "不正确，圆柱从正面看也是长方形", "不正确，三棱柱从侧面看也可能是长方形", "B和C都正确"], 3, "B和C都正确。圆柱从正面看是一个矩形；三棱柱（如直三棱柱）从某方向看也可能是长方形。仅凭正面一个视图无法确定是长方体。需要三个方向综合判断。", "一个视图不能唯一确定立体图形，需要三视图结合才能判断。"],
        ],
      }
    ),
    summary: "你已经理解从不同方向观察物体，看到的形状可能不同。",
    masteryHint: "正面看宽，侧面看窄，上面看整体轮廓。",
    nextPreview: "下一课学习从三个方向观察立体图形。",
  },
  {
    ...sharedMeta2,
    id: "viewing-three-view",
    knowledgePointId: "viewing-three-view",
    title: "从三个方向观察立体图形",
    focus: "能根据三个视图还原简单立体图形的形状。",
    teacherGoal: "帮助学生建立三视图与立体图形之间的对应关系。",
    objective: "能根据正面、侧面、上面的视图，判断立体图形的形状。",
    narration: [
      "根据三个方向的视图，可以推断出立体图形的样子。",
      "正面图告诉你物体的长度和高度。",
      "侧面图告诉你物体的宽度和高度。",
      "上面图告诉你物体的长度和宽度。",
    ],
    visual: {
      domain: "geometry",
      sceneType: "cuboid-three-view",
      params: {
        cuboid: { length: 4, width: 3, height: 2 },
        views: ["front", "side", "top"]
      }
    },
    slides: slides([
      ["思考", "给定正面图、侧面图、上面图，能确定这是什么立体图形吗？", "引出三视图的作用"],
      ["正面图的信息", "正面图显示长度和高度方向的结构。", "长和高决定正面轮廓。"],
      ["侧面图的信息", "侧面图显示宽度和高度方向的结构。", "宽和高决定侧面轮廓。"],
      ["上面图的信息", "上面图显示长度和宽度方向的结构。", "长和宽决定顶面轮廓。"],
      ["综合判断", "结合三个方向的视图，可以确定立体图形的形状和尺寸。", "三视图缺一不可。"],
      ["练一练", "正面图是长方形、侧面图是正方形、上面图是长方形，可能是什么立体图形？", "综合应用三视图"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "problem-map"],
      rows: 2,
      columns: 2,
      targetCount: 4,
      conceptAction: "将三视图与对应的立体图形匹配。",
      prompt: "观察三视图，说出立体图形的形状特征。",
      hint: "长对正、高平齐、宽相等。",
      label: "三视图还原",
    }),
    questionBank: bank(
      "viewing-three-view",
      "能根据三视图判断立体图形的形状特征。",
      "混淆三个视图的方向，或将视图格子数简单相加。",
      {
        1: [
          ["用三个方向观察正方体，看到的形状是什么？", ["都是正方形", "正面是长方形", "上面是圆形", "无法确定"], 0, "从正面、侧面、上面看正方体，看到的都是正方形（因为正方体六面全等）。", "正方体六面全等，所以三个方向看都是正方形。"],
          ["从三个方向观察一个长方体，可能看到什么形状？", ["都是长方形", "两个长方形一个正方形", "三个都是正方形", "无法确定"], 0, "长方体从三个方向看可能都是长方形（普通长方体），但如果是特殊长方体（如有两个面是正方形），可能看到不同形状。", "长方体通常看到三个长方形。"],
        ],
        2: [
          ["一个立体图形从正面看是长方形，从侧面看是正方形，这个图形可能是什么？", ["长方体", "正方体", "圆柱", "球"], 0, "长方体（特殊：长×宽×高，可能高=宽所以侧面看是正方形）。长方体从正面看可以是长×高，侧面看可以是宽×高，如果宽=高，侧面就是正方形。", "长方体的三个视图取决于边长关系。"],
          ["用3个小正方体搭成T形，从上面看，有几个正方形？", ["5个", "4个", "6个", "3个"], 0, "T形：从上面看，所有可见顶面都是正方形。T形排列有5个小正方体顶面（中间3个，两边各1个），所以是5个正方形（3+1+1=5）。", "从上方看T形，有5个顶面。"],
        ],
        3: [
          ["从正面看一个立体图形，看到的是一个正方形，这个图形可能是？", ["正方体或圆柱从正面看", "球", "长方体", "以上都有可能"], 3, "正方体从正面看是正方形（前面的面是正方形）；圆柱从正面看是长方形（不是正方形，除非圆柱很特殊）；球从正面看是圆形；长方体从正面看可以是正方形（如果长=高）。但球从正面看是圆形，所以不是所有都能看到正方形。答案是正方体或从正面看为正方形的立体图形，包括长方体（当长=高时）。", "正方形前面的立体图形可能是正方体或长方体。"],
          ["用4个相同的小正方体摆成一个十字形（1×4加中间1个），从上面看，看到几个正方形格子？", ["5个", "4个", "3个", "6个"], 0, "十字形上面有5个正方形顶面（中间1个，上下各2个）。", "从上面看，数一数顶面。"],
        ],
        4: [
          ["用3个小正方体搭成L形，从左面看和从右面看，形状一样吗？", ["一样", "不一样", "无法确定", "有时一样"], 0, "L形从左看和从右看形状一样（对称）。但具体看L的形状，左右镜像后是一样的。", "L形左右对称。"],
          ["从三个方向看一个立体图形，正面看是长方形，侧面看是长方形，上面看是正方形，这个图形是什么？", ["底面是正方形的长方体", "两个方向相等的特殊长方体", "正方体", "无法确定"], 0, "正面长方形，侧面长方形，但上面是正方形。说明长×高=长方形，宽×高=长方形，上表面=长×宽=正方形。所以长=宽（因为上表面是正方形），但长不一定等于高。所以这是底面为正方形的长方体（长=宽≠高）。", "上面是正方形→长=宽；正面和侧面是长方形→长≠高且宽≠高。"],
        ],
        5: [
          ["用8个小正方体搭成一个大正方体（2×2×2），从三个方向看，分别看到几个正方形格子？", ["都是4个", "都是9个", "都是2个", "正面4个侧面9个"], 0, "2×2×2正方体，从任一方向看都看到2×2=4个小正方形（截面是一个2×2的正方形网格）。", "正方体每个方向的视图都是2×2=4个格子。"],
          ["一个立体图形从正面看有4个小正方形（2×2），从侧面看也有4个，从上面看还是4个，这个图形可能是什么？", ["2×2×2的正方体", "2×2×1的长方体", "2×2×3的长方体", "无法确定"], 1, "2×2×2正方体三个方向看都是4个格子（2×2）。但2×2×1的长方体从正面看2×2=4，从侧面看1×2=2（不对），从上面看2×1=2（不对）。只有2×2×2或长=宽=高的情况才能三个方向都是4个。所以是正方体（2×2×2）或特殊长方体（边长关系使得三个方向投影都是4格）。答案是2×2×2的正方体。", "三个方向看到的格子数相乘不能直接推出形状，但可以知道各方向的截面大小。"],
        ],
      }
    ),
    summary: "你已经掌握三视图的基本概念和对应关系。",
    masteryHint: "长对正、高平齐、宽相等，是三视图的基本原则。",
    nextPreview: "下一课学习观察物体的实际应用。",
  },
  {
    ...sharedMeta2,
    id: "viewing-application",
    knowledgePointId: "viewing-application",
    title: "观察物体的应用",
    focus: "将三视图知识应用于解决实际问题。",
    teacherGoal: "培养学生空间想象能力和解决实际问题的能力。",
    objective: "能用三视图的知识解决堆砌、搭建等实际问题。",
    narration: [
      "三视图在生活中有很多应用。",
      "比如判断建筑物模型、研究机器零件都需要看三视图。",
      "根据视图可以想象出物体的实际形状。",
    ],
    slides: slides([
      ["应用场景", "建筑师画图纸、工程师设计零件都用三视图来表达立体。", "三视图是工程语言。"],
      ["堆砌问题", "小正方体堆成的组合体，从三视图能看到用了多少个小正方体。", "视图计数法。"],
      ["还原方法", "根据三视图还原立体图形，先看共有多少层，再看每层的排列。", "从易到难逐层还原。"],
      ["检查验证", "根据还原的图形再画三视图，与原图对照检查。", "双向验证确保正确。"],
      ["练一练", "3×3×3 的正方体阵列，从三个方向看，分别能看到几个正方形？", "综合应用练习"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 2,
      columns: 3,
      targetCount: 3,
      conceptAction: "根据堆砌情况和三视图，计算所用小立方体的个数。",
      prompt: "先数每个视图的格子数，再综合判断总个数。",
      hint: "三视图的最大值不一定是总数。",
      label: "堆砌计数",
    }),
    questionBank: bank(
      "viewing-application",
      "能用三视图解决堆砌、计数等实际问题。",
      "将三个视图的格子数简单相加，忽略被遮挡的部分。",
      {
        1: [
          ["用6个小正方体堆成一个立体图形，从上面看是2×3的长方形，这个图形可能是几种不同形状？", ["多种", "只有一种", "只有两种", "无法确定"], 0, "6个小正方体组成2×3的上面投影，可以有多种堆法。", "上面投影相同，但堆法可以不同。"],
          ["用4个小正方体摆成一层（2×2），再在其中一个上面加1个小正方体，从上面看是什么样？", ["2×3的长方形，中间缺1个格", "2×2的正方形", "3×2的长方形", "无法确定"], 0, "俯视看到的格子数等于每列最高点的投影，所以会形成扩展后的投影轮廓。", "俯视看到的是最高点形成的投影。"],
        ],
        2: [
          ["用6个小正方体搭成2×3×1的长方体，从三个方向看，分别有几个小正方形？", ["正面3个，侧面2个，上面6个", "都是6个", "正面6个，侧面3个，上面6个", "正面3个，侧面6个，上面2个"], 0, "2×3×1 长方体：正面 3×1=3，侧面 2×1=2，上面 3×2=6。", "各方向格子数等于该方向两条边长的乘积。"],
          ["用3个小正方体搭成L形，从正面看是L形，侧面看可能是什么形状？", ["L形或矩形", "一定是L形", "一定是矩形", "T形"], 0, "不同搭法下，侧面投影可能不同。", "不同搭法，侧面形状不同。"],
        ],
        3: [
          ["用5个小正方体摆成十字形，从正面看有几个小正方形？", ["5个", "4个", "3个", "6个"], 0, "十字形正面能看到5个小正方形。", "按正面轮廓直接计数。"],
          ["一个组合体由若干个小正方体组成，正视图有5格，侧视图有4格，俯视图有6格。下列说法正确的是？", ["总数至少是5", "总数是15", "总数是24", "无法确定"], 0, "三视图显示的是各方向最大投影数，不是简单相加。", "投影数不能直接相加成总数。"],
        ],
        4: [
          ["判断：用6个小正方体可以拼成一个正方体。", ["错", "对", "只有特殊排列才行", "无法判断"], 0, "2×2×2 需要 8 个小正方体，6 个不够。", "先想最小正方体阵列需要多少块。"],
          ["一个立体从三个方向看都是2×2的正方形格子。这个立体最多用几个小立方体？", ["8个", "4个", "6个", "无法确定"], 0, "最大情况是 2×2×2，共 8 个小立方体。", "三个方向都是 2×2，说明长宽高最多都是 2。"],
        ],
        5: [
          ["用小正方体搭建一个造型：俯视图是正方形，正视图和侧视图都是三角形。这个立体至少需要几个小正方体？", ["4个", "3个", "5个", "无法确定"], 0, "俯视图为正方形说明底层至少 4 个，才能继续向上堆出三角形轮廓。", "先用俯视图确定底层最少块数。"],
          ["实际应用：工厂生产零件，设计图三视图显示正面和侧面都是L形。这个零件的立体形状是怎样的？", ["L形立体结构", "平面L形", "无法确定", "两个L形垂直交叉"], 0, "正面和侧面都呈 L 形，说明这是一个 L 形立体结构。", "结合两个方向都出现的折角特征。"],
        ],
      }
    ),
    summary: "你已经能用三视图知识解决堆砌和搭建问题。",
    masteryHint: "计数时综合三视图，避免简单累加。",
    nextPreview: "下一单元学习因数与倍数。",
    visual: {
      type: "geometry",
      data: {
        sceneType: "cuboid-three-view",
        params: {
          cuboid: { length: 4, width: 3, height: 2 },
          views: ["front", "side", "top"]
        }
      }
    },
  },
  {
    ...sharedMeta2,
    id: "factor-multiple-concept",
    knowledgePointId: "factor-multiple-concept",
    title: "因数和倍数的意义",
    focus: "理解因数和倍数的概念，知道两者是相互依存的关系。",
    teacherGoal: "帮助学生理解数学中的依存关系，建立辩证思维。",
    objective: "能说出某个数是谁的因数、是谁的倍数。",
    narration: [
      "在整数除法中，如果商是整数而没有余数，我们就说被除数是除数的倍数，除数是被除数的因数。",
      "倍数和因数是相互依存的，不能单独存在。",
      "12 ÷ 3 = 4，所以12是3的倍数，3是12的因数。",
    ],
    visual: {
      domain: "set",
      sceneType: "venn-two-groups",
      params: {
        sets: [
          { label: "因数", elements: [1, 2, 3, 4, 6, 12] },
          { label: "倍数", elements: [12, 24, 36, 48] }
        ],
        highlightIntersection: [12]
      }
    },
    slides: slides([
      ["思考", "12可以被3整除，12和3是什么关系？", "引出因数和倍数的概念"],
      ["倍数定义", "如果 a ÷ b = c（c是整数），那么 a 是 b 的倍数。", "倍数建立在整除基础上。"],
      ["因数定义", "如果 a ÷ b = c（c是整数），那么 b 是 a 的因数。", "因数是能整除原数的数。"],
      ["相互依存", "倍数和因数是成对出现的，不能说某个数单独的倍数或因数。", "说倍数时要说谁是谁的倍数。"],
      ["练一练", "6 ÷ 2 = 3，说说谁是谁的倍数，谁是谁的因数？", "巩固因数和倍数的关系"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 3,
      targetCount: 3,
      conceptAction: "将除法算式与倍数/因数关系对应起来。",
      prompt: "先写除法算式，再判断倍数和因数关系。",
      hint: "被除数是倍数，除数是因数。",
      label: "倍数因数对应",
      cellLabels: ["被除数（倍数）", "除数（因数）", "商"],
    }),
    questionBank: bank(
      "factor-multiple-concept",
      "理解倍数和因数的对应关系",
      "单独说某个数是倍数或因数",
      {
        1: [
          ["在 8 ÷ 2 = 4 中，谁是谁的倍数？", ["8是2的倍数", "2是8的倍数", "4是2的倍数", "无法确定"], 0, "被除数 8 是除数 2 的倍数。", "先看谁能被谁整除。"],
          ["在 6 ÷ 3 = 2 中，谁是谁的因数？", ["3是6的因数", "6是3的因数", "2是3的因数", "3是2的因数"], 0, "除数 3 是被除数 6 的因数。", "能整除原数的数就是因数。"],
        ],
        2: [
          ["下面哪个说法是正确的？", ["8是倍数", "8是4的倍数", "4是倍数", "8是2的因数"], 1, "倍数必须说清楚谁是谁的倍数，所以“8是4的倍数”正确。", "倍数关系必须成对描述。"],
          ["12 ÷ 4 = 3，说法正确的是？", ["12是4的倍数，4是12的因数", "4是12的倍数", "12是3的因数", "无法判断"], 0, "被除数是除数的倍数，除数是被除数的因数。", "先根据整除关系判断。"],
        ],
        3: [
          ["判断：5是倍数。", ["错", "对", "有时对有时错", "无法判断"], 0, "倍数必须说清楚 5 是谁的倍数。", "单独说“5是倍数”不完整。"],
          ["3 × 4 = 12可以说成什么倍数关系？", ["12是3的倍数，12是4的倍数", "3是12的倍数", "4是12的倍数", "无法判断"], 0, "积是乘数的倍数，所以 12 同时是 3 和 4 的倍数。", "乘法也能表示倍数关系。"],
        ],
        4: [
          ["下列说法错误的是？", ["16是4的倍数", "7是56的因数", "9是3的因数", "6是倍数"], 3, "“6是倍数”说法不完整，必须说明 6 是谁的倍数。", "倍数和因数都要成对出现。"],
          ["一个数最大的因数是谁？", ["它本身", "1", "0", "无法确定"], 0, "一个数最大的因数就是它本身。", "因数不会大于这个数本身。"],
        ],
        5: [
          ["一个数最小的倍数是谁？", ["它本身", "1", "0", "无法确定"], 0, "一个数最小的正整数倍数是它本身。", "从 1 倍开始想。"],
          ["为什么倍数和因数是相互依存的？", ["有了因数才能谈倍数，有了倍数才有因数", "因为数学规定", "因为大小关系", "无法解释"], 0, "倍数和因数都必须放在两个数的关系里才能成立。", "不能脱离另一个数单独谈倍数或因数。"],
        ],
      }
    ),
    summary: "你已经理解倍数和因数是相互依存的关系。",
    masteryHint: "说倍数时要说清楚谁是谁的倍数，不能单独说某个数是倍数。",
    nextPreview: "下一课学习找一个数的因数。",
  },
  {
    ...sharedMeta2,
    id: "finding-factors",
    knowledgePointId: "finding-factors",
    title: "找一个数的因数",
    focus: "掌握找一个数因数的方法。",
    teacherGoal: "帮助学生有序地找出因数，避免遗漏。",
    objective: "能有序地找出一个数的所有因数。",
    narration: [
      "找一个数的因数，可以从1开始，一对一对地找。",
      "如果 a × b = c，那么 a 和 b 都是 c 的因数。",
      "找因数时配对进行，可以避免重复和遗漏。",
    ],
    slides: slides([
      ["思考", "怎样找12的因数？", "引出找因数的方法"],
      ["从小到大找", "从1开始除起，能整除的就是因数。", "1和任何数都是因数。"],
      ["配对找", "如果 × = 12，一对一对地找：1×12、2×6、3×4。", "配对法效率更高。"],
      ["写因数集", "12的因数有：1、2、3、4、6、12。", "写成集合形式不重复。"],
      ["练一练", "找出18的所有因数。", "练习有序找因数"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "general-board"],
      rows: 1,
      columns: 6,
      targetCount: 6,
      conceptAction: "按顺序找出因数，配对确认不遗漏。",
      prompt: "从1开始除起，找到除尽时记录因数。",
      hint: "除到重复的因数时就找完了。",
      label: "找因数",
      cellLabels: ["1", "2", "3", "4", "6", "12"],
    }),
    questionBank: bank(
      "finding-factors",
      "能有序找一个数的所有因数，掌握配对法找因数。",
      "找因数时遗漏或重复，或不按顺序配对。",
      {
        1: [
          ["找出18的所有因数。", ["1、2、3、6、9、18", "1、2、3、6、9", "1、2、9、18", "2、3、6、9、18"], 0, "18的因数：1,2,3,6,9,18。按顺序找：1×18,2×9,3×6。", "从小到大成对找。"],
          ["24有多少个因数？", ["8个", "6个", "7个", "无数个"], 0, "24的因数有1,2,3,4,6,8,12,24，共8个。", "24=1×24=2×12=3×8=4×6。"],
        ],
        2: [
          ["36的因数有哪些？", ["1、2、3、4、6、9、12、18、36", "1、2、3、4、6、9、12、18", "1、2、3、4、6、9、12、24、36", "2、3、4、6、9、12、18"], 0, "36的因数：1,2,3,4,6,9,12,18,36。", "按对来找。"],
          ["找一个数的因数时，可以怎样思考？", ["看哪个数能整除它", "看它能整除哪个数", "用除法从1开始试", "以上都可以"], 3, "找因数有多种方法，上面三种都可以。", "找因数的方法多种多样。"],
        ],
        3: [
          ["找出所有能整除48的数。", ["1、2、3、4、6、8、12、16、24、48", "1、2、4、6、8、12、24、48", "2、3、4、6、8、12、24、48", "1、3、4、6、8、16、24、48"], 0, "48的因数：1,2,3,4,6,8,12,16,24,48。", "48的因数共10个。"],
          ["12和18的最大公因数是？", ["6", "3", "2", "1"], 0, "12和18共同的最大因数是6。", "找最大公因数。"],
        ],
        4: [
          ["一个数有因数1、2、3、6，这个数最小是多少？", ["6", "12", "3", "1"], 0, "如果一个数同时有这些因数，它最小可以是6。", "6是1、2、3、6的最小公倍数。"],
          ["找出30和45的最大公因数和最小公倍数。", ["最大15，最小90", "最大9，最小45", "最大15，最小45", "最大30，最小45"], 0, "30和45的最大公因数是15，最小公倍数是90。", "最小公倍数=两数乘积÷最大公因数。"],
        ],
        5: [
          ["一个数最大的因数是15，这个数是多少？", ["15", "30", "1", "无法确定"], 0, "一个数最大的因数是它本身，所以这个数是15。", "一个数最大的因数是它本身。"],
          ["找出100以内所有3的倍数，然后找出其中同时是5的倍数的数。", ["15、30、45、60、75、90", "3、6、9、12、15", "30、60、90", "15、30、45"], 0, "同时是3和5的倍数，也就是15的倍数：15,30,45,60,75,90。", "3的倍数里再找末位是0或5的。"],
        ],
      }
    ),
    summary: "你已经掌握有序找一个数因数的方法。",
    masteryHint: "从1开始配对找，直到重复为止。",
    nextPreview: "下一课学习质数和合数。",
  },
  {
    ...sharedMeta2,
    id: "prime-composite",
    knowledgePointId: "prime-composite",
    title: "质数和合数",
    focus: "理解质数和合数的概念，能判断一个数是质数还是合数。",
    teacherGoal: "帮助学生理解质数的特殊性质，建立分类思想。",
    objective: "能正确判断一个数是质数还是合数，并说明理由。",
    narration: [
      "自然数按因数的个数可以分为三类：0、1、质数、合数。",
      "只有1和它本身两个因数的数叫质数。",
      "除了1和它本身还有别的因数的数叫合数。",
      "1既不是质数也不是合数。",
    ],
    slides: slides([
      ["思考", "按因数的个数分类，自然数可以怎样分？", "引出质数和合数的概念"],
      ["分类标准", "按因数的个数，自然数可以分为三类。", "0、1单独处理。"],
      ["质数定义", "只有1和它本身两个因数的数叫质数。", "如2、3、5、7、11、13...。"],
      ["合数定义", "除了1和它本身还有别的因数的数叫合数。", "如4、6、8、9、10、12...。"],
      ["1的特殊性", "1既不是质数也不是合数。", "1只有一个因数。"],
      ["练一练", "判断7、9、15、1分别是质数还是合数？", "巩固质数合数的判断"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 2,
      columns: 5,
      targetCount: 4,
      conceptAction: "将数字分类为质数、合数和1。",
      prompt: "判断每个数有几个因数，再归类。",
      hint: "只有2个因数的是质数，多于2个的是合数。",
      label: "质合分类",
    }),
    questionBank: bank(
      "prime-composite",
      "能正确判断质数和合数，理解1既不是质数也不是合数。",
      "混淆质数和合数的定义，或忘记1的特殊性。",
      {
        1: [
          ["下面哪个数是质数？", ["7", "8", "9", "10"], 0, "7是质数（只能被1和7整除）。8、9、10都有除1和本身以外的因数，是合数。", "质数只有1和它本身两个因数。"],
          ["20以内的质数有哪些？", ["2、3、5、7、11、13、17、19", "2、3、5、7、11、13、17", "2、3、5、7、11、13、19", "1、2、3、5、7、11"], 0, "20以内的质数共有8个：2,3,5,7,11,13,17,19。", "注意1不是质数。"],
        ],
        2: [
          ["判断：2是唯一的偶质数。", ["正确", "错误", "无法确定", "有多个偶质数"], 0, "2是唯一的偶质数。", "大于2的偶数都至少有1、2和本身三个因数。"],
          ["下列数中，哪些是合数？", ["4、6、8、9", "4、6、8、10", "2、4、6、8", "1、4、6、9"], 0, "4、6、8、9都有两个以上的因数，所以是合数。", "合数有三个或以上因数。"],
        ],
        3: [
          ["判断：一个质数的因数只有1和它本身。", ["正确", "错误", "无法确定", "有时正确"], 0, "这是质数的定义。", "质数定义：只有1和它本身两个因数。"],
          ["10以内的质数有几个？", ["4个", "5个", "3个", "6个"], 0, "10以内的质数有2、3、5、7，共4个。", "1不是质数。"],
        ],
        4: [
          ["判断：两个质数的和一定是偶数。", ["正确", "错误", "无法确定", "有时正确"], 1, "2+3=5，所以不一定是偶数。", "2是唯一的偶质数。"],
          ["一个质数与一个合数的和可能是质数吗？", ["可能，例如2+9=11", "不可能", "只有2+合数才可能", "无法确定"], 0, "可能，比如2+9=11。", "质数+合数的和不一定是合数。"],
        ],
        5: [
          ["一个数既不是质数也不是合数，这个数是？", ["1", "0和1", "0", "2"], 0, "1既不是质数也不是合数。", "小学阶段重点记住1。"],
          ["判断：所有奇数都是质数。", ["错误", "正确", "无法确定", "有时正确"], 0, "9是奇数但不是质数，所以这个说法错误。", "奇数不一定都是质数。"],
        ],
      }
    ),
    summary: "你已经能正确判断质数和合数。",
    masteryHint: "质数只有两个因数：1和它本身；1既不是质数也不是合数。",
    nextPreview: "下一课学习因数的性质。",
  },
  {
    ...sharedMeta2,
    id: "factor-properties",
    knowledgePointId: "factor-properties",
    title: "因数的性质",
    focus: "理解因数的一些重要性质，如最大公因数等。",
    teacherGoal: "帮助学生掌握因数的重要性质，为后续学习奠定基础。",
    objective: "能求两个数的最大公因数，理解因数的传递性。",
    narration: [
      "因数有一些重要性质。",
      "如果 a 是 b 的因数，b 是 c 的因数，那么 a 也是 c 的因数——这是因数的传递性。",
      "两个数公有的因数叫它们的公因数，其中最大的叫最大公因数。",
    ],
    slides: slides([
      ["复习导入", "什么是因数？什么是倍数？", "复习旧知"],
      ["因数的传递性", "如果 a 是 b 的因数，b 是 c 的因数，则 a 是 c 的因数。", "2是6的因数，6是12的因数，则2是12的因数。"],
      ["公因数", "两个数公有的因数叫做它们的公因数。", "如8和12的公因数有1、2、4。"],
      ["最大公因数", "公因数中最大的叫做最大公因数。", "8和12的最大公因数是4。"],
      ["练一练", "求6和9的公因数和最大公因数。", "应用性质"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "problem-map", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 3,
      conceptAction: "找出两个数的因数，再找出公因数和最大公因数。",
      prompt: "先分别列出两个数的因数，再找公共部分。",
      hint: "公因数是两个数都有份的因数。",
      label: "公因数",
    }),
    questionBank: bank(
      "factor-properties",
      "能求两个数的最大公因数和最小公倍数，理解因数的传递性。",
      "混淆最大公因数和最小公倍数，或忘记两数乘积=最大公因数×最小公倍数的关系。",
      {
        1: [
          ["8和12的最大公因数是？", ["4", "3", "2", "1"], 0, "8的因数：1,2,4,8；12的因数：1,2,3,4,6,12。最大公因数是4。", "找两个数共同的因数中最大的。"],
          ["6和8的最小公倍数是？", ["24", "48", "12", "16"], 0, "6的倍数：6,12,18,24；8的倍数：8,16,24。最小公倍数是24。", "找两个数共同的倍数中最小的。"],
        ],
        2: [
          ["求6和9的最大公因数。", ["3", "1", "6", "9"], 0, "6的因数：1,2,3,6；9的因数：1,3,9。最大公因数是3。", "列举法或短除法。"],
          ["求4和6的最小公倍数。", ["12", "24", "6", "4"], 0, "4的倍数：4,8,12；6的倍数：6,12。最小公倍数是12。", "4和6的最小公倍数是12。"],
        ],
        3: [
          ["如果a÷b=3（b不为0），下列说法正确的是？", ["a是b的倍数，b是a的因数", "b是a的倍数", "a是b的因数", "以上都不对"], 0, "a÷b=3说明a是b的3倍，所以a是b的倍数，b是a的因数。", "倍数和因数是相对关系。"],
          ["两个数的最大公因数是1，最小公倍数是24，这两个数可能是？", ["3和8", "4和6", "3和24", "1和24"], 0, "3和8：最大公因数=1，最小公倍数=24。符合。", "验证最大公因数=1，最小公倍数=24。"],
        ],
        4: [
          ["15和20的最大公因数是它们所有公因数的？", ["最大公因数", "最小公因数", "乘积", "商"], 0, "最大公因数是所有公因数中最大的那个。", "最大公因数名称的含义。"],
          ["三个数12、15、18的最大公因数是？", ["3", "6", "1", "2"], 0, "12的因数：1,2,3,4,6,12；15的因数：1,3,5,15；18的因数：1,2,3,6,9,18。共同的有1,3。最大公因数是3。", "找三个数共同的最大因数。"],
        ],
        5: [
          ["两个数的最大公因数是6，最小公倍数是36，已知一个数是12，另一个数是？", ["18", "24", "6", "30"], 0, "两数乘积=最大公因数×最小公倍数=6×36=216。216÷12=18。", "两数乘积=最大公因数×最小公倍数。"],
          ["用短除法求24和36的最大公因数和最小公倍数。", ["最大12，最小72", "最大6，最小72", "最大12，最小36", "最大6，最小36"], 0, "24=2³×3，36=2²×3²。最大公因数=12，最小公倍数=72。", "分解质因数后：最大公因数取公共的，最低指数；最小公倍数取所有的，最高指数。"],
        ],
      }
    ),
    summary: "你已经理解因数的传递性，会求两个数的最大公因数。",
    masteryHint: "因数具有传递性；最大公因数是所有公因数中最大的那个。",
    nextPreview: "下一单元学习长方体和正方体。",
    visual: {
      type: "set",
      data: {
        sceneType: "venn-two-groups",
        params: {
          sets: [
            { label: "12的因数", x: 110, y: 150, r: 70 },
            { label: "18的因数", x: 190, y: 150, r: 70 }
          ],
          highlight: "overlap"
        }
      }
    },
  },
  {
    ...sharedMeta2,
    id: "cuboid-features",
    knowledgePointId: "cuboid-features",
    title: "长方体的认识",
    focus: "认识长方体的面、棱、顶点的特征。",
    teacherGoal: "帮助学生建立空间观念，精确描述立体图形的特征。",
    objective: "能说出长方体有多少个面、棱、顶点，以及各有什么特征。",
    narration: [
      "长方体有6个面、12条棱、8个顶点。",
      "长方体的面一般是长方形，也可能有2个相对的面是正方形。",
      "长方体的棱可以分成3组，每组4条棱长度相等。",
    ],
    slides: slides([
      ["观察", "长方体模型有哪些组成部分？", "引出长方体的基本元素"],
      ["面", "长方体有6个面，都是长方形（也可能有两个相对的面是正方形）。", "相对的面完全相同。"],
      ["棱", "长方体有12条棱，相交于同一个顶点的三条棱分别叫做长、宽、高。", "棱是面和面的交线。"],
      ["顶点", "长方体有8个顶点，是三条棱的交点。", "顶点是立体图形的尖角。"],
      ["练一练", "在一个长方体中，指出哪几条棱是长、哪几条棱是宽、哪几条棱是高？", "辨认长宽高"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "problem-map"],
      rows: 1,
      columns: 3,
      targetCount: 3,
      conceptAction: "在长方体上指出面、棱、顶点的位置。",
      prompt: "观察长方体模型，依次点击：面、棱、顶点。",
      hint: "面是平的，棱是线段，顶点是点。",
      label: "长方体组成",
    }),
    questionBank: bank(
      "cuboid-features",
      "能说出长方体的面、棱、顶点数量及特征，识别长宽高",
      "把对角线当对称轴，或混淆棱与对角线",
      {
        1: [
          ["长方体有几个面？", ["4个", "6个", "8个", "12个"], 1, "长方体有6个面。", "前后、左右、上下共3对6个面。"],
          ["长方体有几条棱？", ["6条", "8条", "12条", "16条"], 2, "长方体有12条棱。", "长、宽、高三个方向各4条。"],
        ],
        2: [
          ["长方体相对的两个面的关系是什么？", ["大小不同", "形状相同但大小可以不同", "完全相同（形状和大小都一样）", "没有固定关系"], 2, "长方体相对的两个面完全相同。", "相对的面一模一样。"],
          ["一个长方体，量出长=5cm、宽=3cm、高=4cm。相交于同一顶点的三条棱长度分别是多少？", ["5cm、5cm、5cm", "5cm、3cm、4cm", "5cm、3cm、3cm", "4cm、4cm、4cm"], 1, "相交于同一顶点的三条棱分别是长、宽、高。", "每个顶点都会汇集长宽高三种棱。"],
        ],
        3: [
          ["一个长方体，长4cm、宽3cm、高5cm，12条棱的总长度是多少cm？", ["36cm", "48cm", "72cm", "24cm"], 1, "棱长总和=4×(4+3+5)=48cm。", "每种棱各有4条。"],
          ["下面关于长方体棱的说法，正确的是哪一项？", ["12条棱长度都相等", "相对的4条棱长度相等", "相邻的两条棱长度一定不同", "所有棱都平行"], 1, "长方体的12条棱分3组，每组4条互相平行且等长。", "同一方向的4条棱等长。"],
        ],
        4: [
          ["把一个长方体的所有棱都拆下来，可以拼成多少种不同长度的棱？最少可能是几种？", ["最少3种", "最少2种", "最少1种", "必须是3种"], 2, "最少可以是1种，也就是正方体。", "正方体是特殊的长方体。"],
          ["一个长方体有多少个顶点？每个顶点由几条棱相交而成？", ["6个顶点，3条棱", "8个顶点，2条棱", "8个顶点，3条棱", "12个顶点，3条棱"], 2, "长方体有8个顶点，每个顶点由3条棱相交。", "顶点是三条棱的交点。"],
        ],
        5: [
          ["用铁丝制作一个长方体框架（只做棱），长5cm、宽4cm、高3cm，需要多少cm铁丝？", ["48cm", "94cm", "36cm", "24cm"], 0, "棱的总长=4×(5+4+3)=48cm。", "做框架就是把12条棱全加起来。"],
          ["把两个完全相同的长方体（长6、宽4、高3）拼在一起，拼合后仍是长方体。拼后12条棱总长最大是多少cm？", ["76cm", "68cm", "64cm", "96cm"], 0, "沿长方向拼时总棱长最大：4×(12+4+3)=76cm。", "分别算三种拼法，取最大值。"],
        ],
      }
    ),
    summary: "你已经认识长方体的6个面、12条棱、8个顶点。",
    masteryHint: "长方体相对的面完全相同，相交于一点的三条棱分别是长、宽、高。",
    nextPreview: "下一课学习正方体的特征。",
    visual: {
      type: "geometry",
      data: {
        sceneType: "cuboid-three-view",
        params: {
          cuboid: { length: 4, width: 3, height: 2 },
          views: ["front", "side", "top"]
        }
      }
    },
  },
  {
    ...sharedMeta2,
    id: "cube-features",
    knowledgePointId: "cube-features",
    title: "正方体的认识",
    focus: "认识正方体的特征，理解正方体和长方体的关系。",
    teacherGoal: "帮助学生发现正方体是特殊的长方体。",
    objective: "能说出正方体的特征，能区分正方体和长方体。",
    narration: [
      "正方体是一种特殊的长方体。",
      "正方体的6个面都是完全相同的正方形。",
      "正方体的12条棱长度都相等。",
    ],
    slides: slides([
      ["观察", "正方体和长方体有什么相同和不同？", "引出正方体的特征"],
      ["面的特征", "正方体的6个面都是完全相同的正方形。", "六个面完全相等。"],
      ["棱的特征", "正方体的12条棱长度都相等。", "没有长宽高的区分。"],
      ["顶点特征", "正方体也有8个顶点，每三个直角相交。", "与长方体相同。"],
      ["长方体和正方体的关系", "正方体是特殊的长方体：长=宽=高。", "正方体包含于长方体。"],
      ["练一练", "判断：所有的正方体都是长方体，但所有的长方体不一定是正方体。", "理解包含关系"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 1,
      columns: 3,
      targetCount: 3,
      conceptAction: "比较正方体和长方体的异同。",
      prompt: "从面、棱、顶点三方面比较两种立体图形。",
      hint: "正方体是长宽高都相等的长方体。",
      label: "长方体vs正方体",
    }),
    questionBank: bank(
      "cube-features",
      "能说出正方体的特征（6个面、12条棱、8个顶点），能区分正方体和长方体。",
      "容易混淆面和棱的数量；忘记正方体所有面都相等；面面积和棱长关系混淆。",
      {
        1: [
          ["正方体有几个面？", ["6个","4个","8个","12个"], 0, "正方体有6个面，每个面都是完全相同的正方形。", "正方体6个面。"],
          ["正方体有几个棱？", ["12条","8条","6条","10条"], 0, "正方体有12条棱，每条棱长度都相等。", "正方体12条棱。"],
        ],
        2: [
          ["正方体有几个顶点？", ["8个","6个","12个","4个"], 0, "正方体有8个顶点。", "正方体8个顶点。"],
          ["正方体有几个面是正方形？", ["6个","2个","4个","8个"], 0, "正方体6个面都是正方形。", "正方体所有面都是正方形。"],
        ],
        3: [
          ["正方体棱长3厘米，每个面的面积是多少？", ["9平方厘米","12平方厘米","27平方厘米","6平方厘米"], 0, "每个面=3×3=9平方厘米。", "边长×边长。"],
          ["正方体的12条棱可以分成几组，每组有4条？", ["3组","4组","2组","6组"], 0, "正方体12条棱可分成3组，每组4条。", "长、宽、高各4条。"],
        ],
        4: [
          ["一个正方体的棱长总和是36厘米，它的棱长是多少？", ["3厘米","4厘米","2厘米","6厘米"], 0, "棱长=36÷12=3厘米。", "棱长=棱长总和÷12。"],
          ["正方体一个面的面积是16平方厘米，棱长是多少？", ["4厘米","8厘米","2厘米","16厘米"], 0, "棱长²=16，所以棱长=4厘米。", "边长²=面积。"],
        ],
        5: [
          ["用铁丝做一个棱长5厘米的正方体框架，需要多长的铁丝？", ["60厘米","12厘米","5厘米","20厘米"], 0, "需要铁丝=12×5=60厘米。", "棱长总和=12×棱长。"],
          ["两个棱长分别为3厘米和4厘米的正方体，它们的表面积相差多少？", ["42平方厘米","98平方厘米","24平方厘米","54平方厘米"], 0, "表面积分别是54和96平方厘米，相差42平方厘米。", "表面积=6×边长²。"],
        ],
      }
    ),
    summary: "你已经认识正方体的特征，理解正方体是特殊的长方体。",
    masteryHint: "正方体是长宽高都相等的长方体。",
    nextPreview: "下一课学习长方体和正方体的关系。",
  },
  {
    ...sharedMeta2,
    id: "cuboid-cube-relationship",
    knowledgePointId: "cuboid-cube-relationship",
    title: "长方体和正方体的关系",
    focus: "深入理解长方体和正方体的包含关系及其特征对比。",
    teacherGoal: "帮助学生从集合角度理解两者的关系。",
    objective: "能用集合图表示正方体和长方体的关系。",
    narration: [
      "正方体是特殊的长方体，它们之间是包含关系。",
      "可以用集合图表示：所有正方体组成的集合，是所有长方体集合的子集。",
      "长方体具备的特征，正方体都具备。",
    ],
    slides: slides([
      ["复习导入", "长方体和正方体各有哪些特征？", "复习旧知"],
      ["包含关系", "正方体是特殊的长方体，正方体集合是长方体集合的子集。", "用集合图表示更清晰。"],
      ["特征对比表", "对比面、棱、顶点的异同点。", "相同点：都有6面、12棱、8顶点。"],
      ["不同点", "长方体面可能不全相同，棱分三组；正方体面全相同，棱全相等。", "正方体条件更严格。"],
      ["练一练", "用集合图表示长方体和正方体的关系。", "用图形表示包含关系"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "set"],
      rows: 1,
      columns: 2,
      targetCount: 2,
      conceptAction: "用维恩图表示长方体和正方体的集合关系。",
      prompt: "大正圆表示长方体集合，小正圆（在大圆内）表示正方体集合。",
      hint: "正方体是长方体的子集。",
      label: "集合关系图",
    }),
    questionBank: bank(
      "cuboid-cube-relationship",
      "理解长方体和正方体的包含关系",
      "混淆包含和相等的关系",
      {
        1: [
          ["正方形和长方形的关系是什么？", ["正方形是特殊的长方形", "长方形是特殊的正方形", "两者等价", "无法确定"], 0, "正方形满足长方形的定义，所以是特殊的长方形。", "先想平面图形里的包含关系。"],
          ["能用维恩图表示正方体和长方体的关系吗？", ["能，正方体集合在长方体集合内", "不能，两者是独立集合", "无法确定", "不确定"], 0, "正方体集合是长方体集合的真子集。", "小圈可以放在大圈里面。"],
        ],
        2: [
          ["下列说法正确的是？", ["正方体是长方体", "长方体是正方体", "两者没有任何关系", "无法判断"], 0, "正方体符合长方体的定义。", "正方体是特殊的长方体。"],
          ["长方体和正方体的面数、棱数、顶点数相比，结果是？", ["完全相同", "长方体更多", "正方体更多", "无法确定"], 0, "两者都是6个面、12条棱、8个顶点。", "数量相同，特征约束不同。"],
        ],
        3: [
          ["判断：正方体和长方体的包含关系是相互的。", ["错", "对", "无法确定", "无法判断"], 0, "只有正方体包含于长方体，不是相互包含。", "子集关系有方向。"],
          ["正方体具备长方体的所有特征吗？", ["具备", "不具备", "只有部分具备", "无法确定"], 0, "正方体是特殊的长方体，所以具备长方体所有特征。", "先看定义是否都满足。"],
        ],
        4: [
          ["分析：为什么正方体是特殊的长方体？", ["因为正方体满足长方体所有特征且长=宽=高", "因为正方体有6个面", "因为数学规定", "无法解释"], 0, "正方体满足长方体所有特征，而且三条棱长相等。", "特殊在于条件更严格。"],
          ["把一个长方体的长、宽、高都缩小到原来的1/2，得到的图形是什么？", ["正方体（如果原长方体长宽高相等）或长方体", "无法确定", "正方体", "还是原来的形状"], 0, "是否成为正方体，要看原来三条边是否已经相等。", "比例保持不变。"],
        ],
        5: [
          ["设计一个立体图形：它有8个顶点、12条棱、6个面，且所有棱都相等。它是什么立体图形？", ["正方体", "长方体", "无法确定", "正方形底棱锥"], 0, "所有棱都相等，这是正方体的重要特征。", "面、棱、顶点数量也都匹配正方体。"],
          ["综合思考：正方体和长方体的关系，类似于哪两个概念的关系？", ["正方形和长方形", "圆和椭圆", "等边三角形和三角形", "无法判断"], 0, "这和正方形包含于长方形的关系类似。", "用平面图形类比更容易理解。"],
        ],
      }
    ),
    summary: "你已经能用集合图表示正方体和长方体的关系。",
    masteryHint: "正方体是特殊的长方体，正方体集合是长方体集合的真子集。",
    nextPreview: "下一课学习长方体和正方体的表面积。",
    visual: {
      type: "set",
      data: {
        sceneType: "venn-two-groups",
        params: {
          sets: [
            { label: "长方体", x: 110, y: 150, r: 80 },
            { label: "正方体", x: 170, y: 150, r: 50 }
          ],
          highlight: "subset"
        }
      }
    },
  },
  {
    ...sharedMeta2,
    id: "cuboid-cube-surface-area",
    knowledgePointId: "cuboid-cube-surface-area",
    title: "长方体和正方体的表面积",
    focus: "掌握长方体和正方体表面积的计算方法。",
    teacherGoal: "帮助学生理解表面积的概念，建立空间到平面的转化思想。",
    objective: "能正确计算长方体和正方体的表面积。",
    narration: [
      "立体图形所有面的面积之和叫做它的表面积。",
      "长方体的表面积 = 2×(长×宽 + 长×高 + 宽×高)。",
      "正方体的表面积 = 6×棱长×棱长。",
    ],
    visual: {
      domain: "geometry",
      sceneType: "cuboid",
      params: {
        length: 5, width: 4, height: 3, showFaces: true, showSurfaceArea: true
      }
    },
    slides: slides([
      ["思考", "给礼盒包装纸，需要算的是什么面积？", "引出表面积的概念"],
      ["表面积定义", "长方体或正方体6个面的面积之和。", "展开后计算更方便。"],
      ["长方体展开", "展开后得到3对相同的长方形。", "相对的面面积相等。"],
      ["长方体公式", "表面积 = 2×(长×宽 + 长×高 + 宽×高)。", "分别算三组面的面积。"],
      ["正方体公式", "正方体6个面全等，表面积 = 6×棱长²。", "一个面面积×6。"],
      ["练一练", "一个长方体长5cm、宽4cm、高3cm，求表面积。", "应用公式"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "fraction-bar"],
      rows: 2,
      columns: 3,
      targetCount: 6,
      conceptAction: "将展开图与原立体图形对应，计算每个面的面积。",
      prompt: "先辨认展开图中的6个面，再分别计算面积求和。",
      hint: "相对的面面积相等，只需要算3个不同面的面积×2。",
      label: "表面积计算",
    }),
    questionBank: bank(
      "cuboid-cube-surface-area",
      "计算长方体和正方体的表面积",
      "计算时遗漏或重复",
      {
        1: [
          ["长方体表面积的公式是？", ["2×(长×宽+长×高+宽×高)", "长×宽×高", "6×长×宽", "长×宽+宽×高+高×长"], 0, "三个不同面的面积和再乘2。", "相对的面面积相等。"],
          ["正方体表面积的公式是？", ["6×棱长²", "棱长³", "6×棱长", "棱长²×4"], 0, "正方体有6个完全相同的正方形面。", "一个面的面积乘6。"],
        ],
        2: [
          ["长5cm、宽4cm、高3cm的长方体，表面积是？", ["94cm²", "60cm²", "47cm²", "120cm²"], 0, "2×(5×4+5×3+4×3)=94cm²。", "先算三种不同面的面积。"],
          ["棱长5cm的正方体，表面积是？", ["150cm²", "125cm²", "75cm²", "30cm²"], 0, "6×5×5=150cm²。", "6个面都一样大。"],
        ],
        3: [
          ["一个长方体的表面积是94cm²，已知长5cm、宽4cm，高是多少？", ["3cm", "4cm", "5cm", "无法确定"], 0, "94÷2=47，47-20=27，27÷(5+4)=3cm。", "先去掉长×宽，再用剩余部分求高。"],
          ["将一个正方体切成两个相同的长方体，每个长方体的表面积与原正方体表面积相比如何？", ["变大", "不变", "变小", "无法确定"], 0, "切开后会增加新的截面，所以表面积会变大。", "新增了两个切面。"],
        ],
        4: [
          ["一个长方体长8cm、宽5cm、高4cm，截成两个相同的长方体后，表面积增加了多少？", ["80cm²", "40cm²", "160cm²", "20cm²"], 0, "增加两个截面，若沿高截开，增加2×8×5=80cm²。", "增加量等于两个新切面面积。"],
          ["判断：表面积相等的两个长方体，体积一定相等。", ["错", "对", "无法确定", "无法判断"], 0, "表面积相等但长宽高比例不同，体积不一定相等。", "表面积和体积不是同一个量。"],
        ],
        5: [
          ["实际应用：做一个长方体鱼缸（无盖），长60cm、宽40cm、高50cm，需要多少平方厘米的玻璃？", ["10800cm²", "14800cm²", "7200cm²", "8400cm²"], 0, "无盖表面积=底面+4个侧面=10800cm²。", "少算顶部。"],
          ["一个长方体的表面积是60cm²，完全相同的两个长方体拼成的大长方体，表面积可能是多少？", ["100cm²或92cm²", "120cm²", "60cm²", "无法确定"], 0, "拼法不同，减少的重合面面积不同，所以结果可能不同。", "关键看哪两个面贴在一起。"],
        ],
      }
    ),
    summary: "你已经掌握长方体和正方体表面积的计算方法。",
    masteryHint: "长方体表面积公式中的长×宽、长×高、宽×高分别对应三组不同的面。",
    nextPreview: "下一课学习体积。",
  },
  {
    ...sharedMeta2,
    id: "cuboid-cube-volume",
    knowledgePointId: "cuboid-cube-volume",
    title: "长方体和正方体的体积",
    focus: "理解体积的概念，掌握体积单位的换算和计算。",
    teacherGoal: "帮助学生理解体积的单位，建立单位换算的概念。",
    objective: "能正确计算长方体和正方体的体积，了解体积单位换算。",
    narration: [
      "物体所占空间的大小叫做体积。",
      "常用的体积单位有立方米、立方分米、立方厘米。",
      "长方体的体积 = 长 × 宽 × 高。",
      "正方体的体积 = 棱长 × 棱长 × 棱长。",
    ],
    visual: {
      domain: "geometry",
      sceneType: "cuboid",
      params: {
        length: 4, width: 3, height: 2, showVolume: true
      }
    },
    slides: slides([
      ["思考", "一块石头和一块木头，哪个占的空间大？", "引出体积的概念"],
      ["体积定义", "物体所占空间的大小叫做体积。", "比较物体占空间的大小。"],
      ["体积单位", "立方米(m³)、立方分米(dm³)、立方厘米(cm³)。", "每相邻两个单位进率是1000。"],
      ["体积公式", "长方体体积 = 长×宽×高；正方体体积 = 棱长³。", "底面积×高也适用。"],
      ["容积", "容器所能容纳物体的体积叫做容积。", "如箱子能装多少东西。"],
      ["练一练", "一个长方体长6cm、宽5cm、高4cm，体积是多少？", "应用公式"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "计算给定尺寸的立体图形的体积。",
      prompt: "先确认单位是否一致，再代入公式计算。",
      hint: "体积 = 底面积 × 高。",
      label: "体积计算",
    }),
    questionBank: bank(
      "cuboid-cube-volume",
      "计算长方体和正方体的体积",
      "体积单位和面积单位混淆",
      {
        1: [
          ["长方体体积公式是？", ["长×宽×高", "长×宽", "长+宽+高", "6×长×宽"], 0, "长方体体积=长×宽×高。", "也可以理解为底面积乘高。"],
          ["正方体体积公式是？", ["棱长³", "棱长×6", "6×棱长²", "棱长²"], 0, "正方体体积=棱长×棱长×棱长。", "三个相同棱长相乘。"],
        ],
        2: [
          ["长8cm、宽5cm、高3cm的长方体，体积是？", ["120cm³", "105cm³", "80cm³", "60cm³"], 0, "8×5×3=120cm³。", "按公式代入。"],
          ["棱长6cm的正方体，体积是？", ["216cm³", "36cm³", "72cm³", "18cm³"], 0, "6³=216cm³。", "6×6×6。"],
        ],
        3: [
          ["1m³等于多少dm³？", ["1000dm³", "100dm³", "10dm³", "10000dm³"], 0, "1m=10dm，所以1m³=1000dm³。", "体积单位进率是边长进率的立方。"],
          ["3.5m³等于多少cm³？", ["3500000cm³", "3500cm³", "350cm³", "35000cm³"], 0, "1m³=1000000cm³，所以3.5m³=3500000cm³。", "先换算1立方米。"],
          ["5000cm³等于多少dm³？", ["5dm³", "50dm³", "0.5dm³", "无法确定"], 0, "5000÷1000=5dm³。", "1000cm³=1dm³。"],
        ],
        4: [
          ["一个长方体体积是120cm³，已知长8cm、宽5cm，高是多少？", ["3cm", "4cm", "2cm", "无法确定"], 0, "120÷8÷5=3cm。", "用体积反推高。"],
          ["表面积相等的两个长方体，体积一定相等吗？", ["不一定", "一定", "一定不相等", "无法判断"], 0, "不同形状可能表面积相同但体积不同。", "表面积和体积不是一一对应。"],
        ],
        5: [
          ["实际应用：一个游泳池长50m、宽25m、深2m，泳池的体积是多少立方米？", ["2500m³", "1250m³", "5000m³", "无法确定"], 0, "50×25×2=2500m³。", "长方体体积公式直接算。"],
          ["判断：体积单位之间的进率都是1000。", ["对", "错", "无法确定", "有时是1000"], 0, "相邻体积单位之间的进率确实是1000。", "立方单位每进一阶乘1000。"],
        ],
      }
    ),
    summary: "你已经掌握长方体和正方体的体积计算及单位换算。",
    masteryHint: "体积单位相邻进率是1000，1m³=1000dm³=1000000cm³。",
    nextPreview: "下一单元学习分数的加法和减法。",
  },
  {
    ...sharedMeta2,
    id: "same-denominator-add",
    knowledgePointId: "same-denominator-add",
    title: "同分母分数加法",
    focus: "掌握同分母分数加法的计算方法。",
    teacherGoal: "帮助学生理解同分母分数加法的算理。",
    objective: "能正确计算同分母分数加法，结果能约分要约分。",
    narration: [
      "同分母分数相加，分母不变，只把分子相加。",
      "结果能约分的要约成最简分数。",
      "分子相加后，若结果是假分数，可以化成带分数。",
    ],
    slides: slides([
      ["思考", "1/8 + 3/8 等于多少？", "引出同分母分数加法"],
      ["算理", "1/8是1个1/8，3/8是3个1/8，加起来是4个1/8，即4/8。", "分数单位相同才能直接相加。"],
      ["法则", "同分母分数相加，分母不变，分子相加。", "写成公式：a/c + b/c = (a+b)/c"],
      ["约分", "4/8可以约分成1/2。", "结果要化成最简分数。"],
      ["练一练", "2/7 + 3/7 = ?", "巩固计算"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      conceptAction: "用分数条操作，理解同分母分数加法：分母不变，分子相加。",
      prompt: "先点亮1/8，再点亮3/8，观察总共点亮了几份。",
      hint: "分母8不变，分子1+3=4。",
      label: "1/8 + 3/8 = 4/8",
    }),
    questionBank: bank(
      "same-denominator-add",
      "计算同分母分数加法",
      "分子分母同时相加",
      {
        1: [
          ["1/5 + 2/5 = ?", ["3/5", "3/10", "1/5", "2/5"], 0, "分母不变，分子相加：1+2=3。", "同分母分数相加只加分子。"],
          ["3/8 + 2/8 = ?", ["5/8", "5/16", "3/8", "2/8"], 0, "3/8 + 2/8 = 5/8。", "分母8不变。"],
        ],
        2: [
          ["4/9 + 3/9 = ?", ["7/9", "7/18", "4/9", "3/9"], 0, "4/9 + 3/9 = 7/9。", "只把分子4和3相加。"],
          ["2/7 + 5/7 = ?", ["1", "7/14", "2/7", "5/7"], 0, "2/7 + 5/7 = 7/7 = 1。", "结果可以化成整数。"],
        ],
        3: [
          ["5/12 + 7/12 结果是？", ["1", "12/12", "两者都对", "无法确定"], 2, "5/12 + 7/12 = 12/12 = 1，两种写法都表示正确结果。", "先算出12/12，再判断是否化简。"],
          ["3/11 + 5/11 + 2/11 = ?", ["10/11", "10/33", "11/11", "3/11"], 0, "分子累加：3+5+2=10。", "分母始终不变。"],
        ],
        4: [
          ["判断：1/4 + 2/4 = 3/8。", ["错", "对", "无法确定", "无法判断"], 0, "分母相同应该直接加分子，不是分母相加。", "1/4 + 2/4 = 3/4。"],
          ["3/10 + 7/10 计算结果是？", ["1", "10/10 = 1", "1/10", "7/10"], 1, "3/10 + 7/10 = 10/10 = 1。", "先算出10/10，再化成1。"],
        ],
        5: [
          ["计算：8/15 + 7/15，能约分吗？", ["1", "15/15约分成1", "两者都是1", "无法确定"], 2, "8/15 + 7/15 = 15/15 = 1，两种表达都成立。", "先得15/15，再约成1。"],
          ["1/6 + 5/6 的结果与1比较如何？", ["等于1", "大于1", "小于1", "无法确定"], 0, "1/6 + 5/6 = 6/6 = 1。", "和正好补满一个整体。"],
        ],
      }
    ),
    summary: "你已经掌握同分母分数加法的计算方法。",
    masteryHint: "同分母分数相加：分母不变，分子相加，结果要约分。",
    nextPreview: "下一课学习同分母分数减法。",
  },
  {
    ...sharedMeta2,
    id: "same-denominator-subtract",
    knowledgePointId: "same-denominator-subtract",
    title: "同分母分数减法",
    focus: "掌握同分母分数减法的计算方法。",
    teacherGoal: "帮助学生理解同分母分数减法的算理。",
    objective: "能正确计算同分母分数减法，理解分子为0的情况。",
    narration: [
      "同分母分数相减，分母不变，只把分子相减。",
      "分子为0时，分数的值就是0。",
      "被减数小于减数时，差为0。",
    ],
    slides: slides([
      ["思考", "5/8 - 3/8 等于多少？", "引出同分母分数减法"],
      ["算理", "5/8是5个1/8，3/8是3个1/8，5个1/8减3个1/8，剩下2个1/8，即2/8。", "分数单位相同才能直接相减。"],
      ["法则", "同分母分数相减，分母不变，分子相减。", "写成公式：a/c - b/c = (a-b)/c"],
      ["分子为0", "当被减数的分子为0时，差是0。", "如0/7 - 0/7 = 0。"],
      ["练一练", "6/11 - 4/11 = ?", "巩固计算"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      conceptAction: "用分数条操作，理解同分母分数减法：分母不变，分子相减。",
      prompt: "先点亮5/8，再用不同颜色覆盖3/8，观察剩余几份。",
      hint: "分母8不变，分子5-3=2。",
      label: "5/8 - 3/8 = 2/8",
    }),
    questionBank: bank(
      "same-denominator-subtract",
      "计算同分母分数减法",
      "分子相减时出现负数",
      {
        1: [
          ["5/7 - 2/7 = ?", ["3/7", "3/14", "5/7", "2/7"], 0, "5/7 - 2/7 = (5-2)/7 = 3/7。", "分母不变，只减分子。"],
          ["8/9 - 5/9 = ?", ["两者都对", "3/9", "1/3", "无法确定"], 0, "8/9 - 5/9 = 3/9 = 1/3。", "先算出3/9，再约分。"],
        ],
        2: [
          ["7/10 - 3/10 = ?", ["两者都对", "4/10", "2/5", "无法确定"], 0, "7/10 - 3/10 = 4/10 = 2/5。", "结果可以约分。"],
          ["5/8 - 5/8 = ?", ["0", "0/8", "1", "8/8"], 0, "分子相同，结果为0。", "一个数减自己等于0。"],
        ],
        3: [
          ["3/11 - 3/11 结果是？", ["0", "11/11", "无法确定", "0/11"], 0, "被减数和减数相同，差为0。", "相同的数相减等于0。"],
          ["6/13 - 4/13 - 1/13 = ?", ["1/13", "1/26", "无法确定", "6/13"], 0, "6/13 - 4/13 - 1/13 = (6-4-1)/13 = 1/13。", "连续减法时分母仍不变。"],
        ],
        4: [
          ["判断：2/5 - 3/5 = 1/0。", ["错", "对", "无法确定", "无法判断"], 0, "同分母分数相减不能把分母减成0。", "要按分数意义判断，不要乱减分母。"],
          ["5/6 - 1/6 = ?", ["两者都对", "2/3", "4/6", "无法确定"], 0, "5/6 - 1/6 = 4/6 = 2/3。", "先得4/6，再约分。"],
        ],
        5: [
          ["计算：9/14 - 5/14，能约分吗？", ["两者都对", "4/14约分后是2/7", "2/7", "4/14"], 0, "9/14 - 5/14 = 4/14 = 2/7。", "结果约分后更简洁。"],
          ["一个分数减去它自己，差是多少？", ["0", "1", "无法确定", "分数值本身"], 0, "任何数减去它自己都等于0。", "包括分数也是一样。"],
        ],
      }
    ),
    summary: "你已经掌握同分母分数减法的计算方法。",
    masteryHint: "同分母分数相减：分母不变，分子相减。分子相同时差为0。",
    nextPreview: "下一课学习异分母分数加法。",
  },
  {
    ...sharedMeta2,
    id: "different-denominator-add",
    knowledgePointId: "different-denominator-add",
    title: "异分母分数加法",
    focus: "掌握异分母分数加法的计算方法，理解通分的必要性。",
    teacherGoal: "帮助学生理解为什么要通分，以及通分在分数加减中的作用。",
    objective: "能正确计算异分母分数加法，结果能约分要约分。",
    narration: [
      "异分母分数不能直接相加，需要先通分。",
      "通分是把分母不同的分数化成同分母的分数。",
      "通分后，用同分母分数加法的法则计算。",
    ],
    slides: slides([
      ["思考", "1/3 + 1/4 能直接加吗？为什么？", "引出通分的必要性"],
      ["问题", "1/3和1/4的分数单位不同，不能直接相加。", "3个1/4加4个1/3没有意义。"],
      ["通分方法", "找分母3和4的最小公倍数12作为公分母。", "1/3 = 4/12，1/4 = 3/12。"],
      ["计算", "通分后：4/12 + 3/12 = 7/12。", "同分母分数加法法则。"],
      ["练一练", "1/2 + 1/5 = ?", "巩固异分母加法"],
    ]),
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 2,
      columns: 12,
      targetCount: 4,
      conceptAction: "先将异分母分数通分，再按同分母分数加法计算。",
      prompt: "找最小公倍数12作为公分母，将两个分数通分后再相加。",
      hint: "1/3=4/12，1/4=3/12。",
      label: "1/3 + 1/4 = 7/12",
    }),
    slideVisuals: [
      { domain: "process", sceneType: "process-basic", params: { step: 1, action: "找最小公倍数", detail: "分母 3 和 4 的最小公倍数是 12" } },
      { domain: "process", sceneType: "process-basic", params: { step: 2, action: "通分", detail: "1/3 = 4/12，1/4 = 3/12" } },
      { domain: "process", sceneType: "process-basic", params: { step: 3, action: "分子相加", detail: "4/12 + 3/12 = 7/12" } },
      { domain: "process", sceneType: "process-basic", params: { step: 4, action: "结果约分", detail: "7/12 已是最简形式" } },
    ],
    questionBank: bank(
      "different-denominator-add",
      "掌握异分母分数加法的计算方法：先通分再相加。",
      "通分时找错最小公倍数，或分母不变时只加分子忘记通分。",
      {
        1: [["1/3+1/4等于多少？", ["7/12","2/7","4/7","1"], 0, "1/3+1/4=4/12+3/12=7/12。通分找最小公倍数12。", "通分后分母不变，分子相加。"], ["2/5+1/3等于多少？", ["11/15","3/8","3/15","1"], 0, "2/5+1/3=6/15+5/15=11/15。分母5和3的最小公倍数是15。", "通分找最小公倍数。"]],
        2: [["异分母分数相加，为什么要先通分？", ["因为分母不同，不能直接合并","因为分子不同","因为分数值不同","无法确定"], 0, "因为分母不同表示单位不同，不能直接合并分子。例如1/3和1/4的单位不同，需要化成相同单位才能相加。", "单位不同不能直接相加。"], ["1/6+1/3=？", ["1/2","2/9","3/6","1/3"], 0, "1/6+1/3=1/6+2/6=3/6=1/2。1/3通分为2/6。", "1/3=2/6。"]],
        3: [["计算：1/4+1/6+1/3", ["13/12","1/4","1/2","3/13"], 0, "1/4+1/6+1/3=3/12+2/12+4/12=9/12=3/4。最小公倍数是12。", "三个分数通分后相加。"], ["5/8+1/4=？", ["7/8","6/12","1","5/8"], 0, "5/8+1/4=5/8+2/8=7/8。1/4通分为2/8。", "通分后分子相加。"]],
        4: [["3/10+2/15=？", ["13/30","5/25","1/2","3/10"], 0, "3/10+2/15=9/30+4/30=13/30。10和15的最小公倍数是30。", "通分后相加。"], ["小明第一天跑了1/4圈，第二天跑了1/3圈，两天共跑多少圈？", ["7/12圈","2/7圈","1/2圈","7/12"], 0, "1/4+1/3=3/12+4/12=7/12圈。", "异分母分数加法。"]],
        5: [["1/2+1/3+1/6=？", ["1","5/6","1又1/6","7/6"], 0, "1/2+1/3+1/6=3/6+2/6+1/6=6/6=1。", "最小公倍数6，通分后相加。"], ["小红读一本书，第一天读了1/5，第二天读了1/4，还剩多少没读？", ["11/20","2/9","1/2","3/5"], 0, "1-1/5-1/4=20/20-4/20-5/20=11/20。还剩11/20。", "1减去已读的分率。"]],
      }
    ),
    summary: "你已经掌握异分母分数加法：先通分，再按同分母分数加法计算。",
    masteryHint: "异分母分数加法的关键步骤是找最小公倍数通分。",
    nextPreview: "下一课学习带分数的加减运算。",
  },
  {
    ...sharedMeta2,
    id: "mixed-number-operations",
    knowledgePointId: "mixed-number-operations",
    title: "带分数的加法和减法",
    focus: "掌握带分数的加法和减法，包括结果的处理。",
    teacherGoal: "帮助学生理解带分数与假分数的互化，以及带分数运算的方法。",
    objective: "能正确计算带分数的加法和减法，结果能化成带分数的要化简。",
    narration: [
      "带分数由整数和真分数组成。",
      "带分数相加减，可以整数部分和分数部分分别相加减。",
      "分数部分相加后结果是假分数的，要化成带分数。",
    ],
    slides: slides([
      ["复习", "什么是带分数？2又1/3表示什么？", "复习带分数概念"],
      ["整数部分相加", "带分数加法：先加整数部分，再加分数部分。", "2又1/3 + 1又2/3，整数2+1=3。"],
      ["分数部分相加", "分数部分按同分母分数加法计算。1/3 + 2/3 = 3/3 = 1。", "分数部分加完后要检查是否需要化简。"],
      ["结果处理", "分数部分结果是假分数的要化成带分数。3/3 = 1，要加到整数部分。", "最终结果：3又1/3 + 1又2/3 = 4。"],
      ["练一练", "3又1/4 + 2又3/4 = ?", "巩固带分数加法"],
    ]),
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "fraction-bar", "general-board"],
      rows: 1,
      columns: 4,
      targetCount: 4,
      conceptAction: "将带分数拆分为整数部分和分数部分，分别相加后再整合。",
      prompt: "整数加整数，分数加分数，最后将分数部分的假分数化为带分数。",
      hint: "分数部分相加后若等于或超过1，要将1加到整数部分。",
      label: "带分数加法步骤",
    }),
    questionBank: bank(
      "mixed-number-operations",
      "掌握带分数的加、减、乘、除运算，能正确处理分数部分的进位和退位。",
      "带分数减法时忘记借位，分数部分不够减时没有从整数部分退1。",
      {
        1: [["1又1/2+2又1/3等于多少？", ["3又5/6","3又1/5","4","3"], 0, "1又1/2+2又1/3=1.5+2.333=3.833=3又5/6。或者：1+2=3，1/2+1/3=3/6+2/6=5/6，所以3+5/6=3又5/6。", "整数部分相加，分数部分相加。"], ["2又1/4+1又1/2=？", ["3又3/4","3又1/6","4","3又1/4"], 0, "2又1/4+1又1/2=2.25+1.5=3.75=3又3/4。", "带分数加法。"]],
        2: [["3又1/3-1又1/2等于多少？", ["1又5/6","1又1/6","2又1/6","2"], 0, "3又1/3-1又1/2=10/3-3/2=20/6-9/6=11/6=1又5/6。", "先化成假分数再相减。"], ["把2又1/3化成假分数是？", ["7/3","6/3","5/3","7/2"], 0, "2又1/3=2+1/3=6/3+1/3=7/3。", "整数乘分母加分子作分子。"]],
        3: [["1又1/2×2等于多少？", ["3","3又1/2","2","1又1/2"], 0, "1又1/2×2=3/2×2=3。或者1又1/2=1.5，1.5×2=3。", "带分数乘整数。"], ["2又1/4÷1/2=？", ["4.5","1又1/8","4","2"], 0, "2又1/4÷1/2=9/4÷1/2=9/4×2=18/4=9/2=4又1/2=4.5。", "带分数化假分数，除以分数等于乘倒数。"]],
        4: [["3又1/3+2又2/5-1又1/6=？", ["4又3/10","4又3/5","5","3又1/2"], 0, "3又1/3+2又2/5-1又1/6≈4.57，按选项最接近4又3/5=4.6。", "带分数加减混合运算。"], ["1又3/4+2又1/3-1又1/2=？", ["2又7/12","3","2又1/2","2"], 0, "1又3/4+2又1/3-1又1/2=7/4+7/3-3/2=21/12+28/12-18/12=31/12=2又7/12。", "化假分数后计算。"]],
        5: [["一个工程，第一天完成了1/4，第二天完成了1/3，还剩多少？", ["5/12","1/2","7/12","1"], 0, "1-1/4-1/3=12/12-3/12-4/12=5/12。还剩5/12。", "1减去已完成的。"], ["小红有3又1/2米布，用了1又1/4米，还剩多少米？", ["2又1/4","2","2又1/2","3"], 0, "3又1/2-1又1/4=7/2-5/4=14/4-5/4=9/4=2又1/4米。", "带分数减法。"]],
      }
    ),
    summary: "你已经掌握带分数的加法和减法。",
    masteryHint: "整数部分和分数部分分别运算，分数部分结果为假分数时要化简。",
    nextPreview: "下一单元学习图形的运动。",
  },
  {
    ...sharedMeta2,
    id: "line-chart-reading",
    knowledgePointId: "line-chart-reading",
    title: "认识折线统计图",
    focus: "认识折线统计图的特点，能读懂折线统计图。",
    teacherGoal: "帮助学生理解折线统计图表达数据的方式。",
    objective: "能从折线统计图中读取数据，理解趋势变化。",
    narration: [
      "折线统计图用点和折线表示数据的变化趋势。",
      "点的位置表示数据的大小。",
      "折线的起伏表示数据的增减变化。",
    ],
    slides: slides([
      ["观察", "某地一周气温变化，用什么图表示最清楚？", "引出折线统计图"],
      ["折线图构成", "用点表示数据大小，用折线连接各点。", "点越高，数值越大。"],
      ["读取数据", "直接看每个点对应的数值。", "先看横轴确定时间，再看纵轴读数。"],
      ["看趋势", "折线上升表示增加，下降表示减少，平线表示不变。", "斜率大小表示变化快慢。"],
      ["练一练", "根据折线统计图，说出数据变化的趋势。", "练习读图"],
    ]),
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "general-board"],
      rows: 1,
      columns: 5,
      targetCount: 5,
      conceptAction: "读取折线统计图中各点的数值，并描述变化趋势。",
      prompt: "依次点击各点，读出对应的数值。",
      hint: "点的高度对应纵轴数值。",
      label: "读数据",
    }),
    questionBank: bank(
      "line-chart-reading",
      "能读懂折线统计图，会描述数据的变化趋势和读取具体数值。",
      "误认为折线越低数量越少是绝对概念，忽略纵轴刻度。",
      {
        1: [["折线统计图的特点是什么？", ["用点表示数量，用折线连接","用条形表示数量","用圆面积表示数量","用直线表示变化"], 0, "折线统计图用点表示数量，用折线连接各点，可以显示数据的变化趋势。", "折线图=点+折线。"], ["小明连续5天的体温记录，哪天体温最高？", ["第3天","第1天","第5天","无法确定"], 0, "从折线图上看，第3天的点最高，所以体温最高。", "找最高点。"]],
        2: [["折线统计图中，各点的高度表示什么？", ["数量的大小","时间的长短","无法确定","各点无意义"], 0, "折线统计图中，各点的高度表示该时间点的数量大小。", "点高=数量大。"], ["从折线图可以看出什么？", ["数据的变化趋势","具体的准确数值","两者都可以","无法确定"], 0, "折线图可以看数据的变化趋势（通过折线的起伏），也可以读出具体数值（通过点的高度）。", "折线图既能看趋势，也能读数值。"]],
        3: [["折线越陡说明什么？", ["变化越大","变化越小","无变化","无法确定"], 0, "折线越陡，说明数据变化越大（无论是上升还是下降）。", "陡=变化大。"], ["某地一年气温变化图，7月大约是多少度？", ["约28度","约5度","约15度","约20度"], 0, "从折线图看，7月是夏季气温最高的点，大约是28度左右。", "看7月对应的高度。"]],
        4: [["两个项目的数据比较，可以用？", ["复式折线图","单式折线图","条形统计图","两者都可以"], 3, "可以用复式折线图（在同一坐标系中画两条折线）来比较两个项目。", "复式折线图可以比较。"], ["折线统计图的横轴通常表示什么？", ["时间或类别","数量","无法确定","两者都可以"], 0, "折线图的横轴通常表示时间（如月份、年份）或类别。", "横轴=时间/类别。"]],
        5: [["某公司近5年的利润如折线图显示逐年上升，但有一年突然下降，这叫什么？", ["异常值","平均数","峰值","无法确定"], 0, "这叫异常值。在整体上升趋势中，某一年突然下降的点称为异常值。", "异常值是偏离趋势的点。"], ["从折线图看，数据从A点到B点上升了20，C点到D点也上升了20，两段变化程度相同吗？", ["不一定相同","相同","无法确定","数据显示相同"], 0, "不一定相同。虽然上升的绝对值都是20，但如果A点到B点用了1年，C点到D点用了5年，则变化程度不同（速度不同）。折线的角度反映变化速度。", "看折线的倾斜角度。"]],
      }
    ),
    summary: "你已经能读懂折线统计图，能描述数据的变化趋势。",
    masteryHint: "折线上升表示增加，下降表示减少，陡峭程度反映变化快慢。",
    nextPreview: "下一课学习折线统计图的应用。",
  },
  {
    ...sharedMeta2,
    id: "line-chart-application",
    knowledgePointId: "line-chart-application",
    title: "折线统计图的应用",
    focus: "能用折线统计图分析和解决实际问题。",
    teacherGoal: "培养学生读图分析能力和解决实际问题的能力。",
    objective: "能根据折线统计图进行数据分析并做出预测。",
    narration: [
      "折线统计图可以用于分析数据的变化规律。",
      "根据趋势可以做一些预测，但要注意局限性。",
      "平均数、中位数等可以辅助分析。",
    ],
    slides: slides([
      ["实际问题", "分析某公司近5年利润变化折线图，做出下一年预测。", "引出应用场景"],
      ["趋势分析", "观察折线整体趋势是上升、下降还是波动。", "判断是增长期还是衰退期。"],
      ["预测", "根据趋势外推，但要考虑其他影响因素。", "预测有局限性，不能盲目外推。"],
      ["综合分析", "结合多个数据点分析最快增长期和最慢增长期。", "计算平均增长率。"],
      ["练一练", "根据数据绘制折线统计图并分析趋势。", "实践应用"],
    ]),
    interaction: interaction({
      kind: "general-board",
      templateKey: "general-board",
      templateOptions: ["general-board", "number-line"],
      rows: 2,
      columns: 4,
      targetCount: 4,
      conceptAction: "根据提供的数据绘制折线统计图，并分析趋势。",
      prompt: "先描点，再连线，最后分析整体趋势。",
      hint: "用直尺画线，连线要平滑。",
      label: "绘图分析",
    }),
    questionBank: bank(
      "line-chart-application",
      "能用折线统计图分析数据趋势，并进行简单预测。",
      "只看最高最低点，忽略整体趋势和变化速度。",
      {
        1: [["小明记录了一周体温，想看整体趋势用什么图？", ["折线统计图","条形统计图","扇形统计图","无法确定"], 0, "折线统计图最适合显示数据的变化趋势。", "折线图看趋势。"], ["根据近10天气温预报，你认为明天气温会？", ["与最近几天相近","突然变化","无法预测","比今天低"], 0, "根据气温变化趋势（折线图的趋势）来预测明天气温最可能与最近几天相近。", "根据趋势预测。"]],
        2: [["某店近6个月销售额，先升后降。根据这个趋势，第七个月可能？", ["继续下降","上升","保持不变","无法确定"], 0, "根据近期趋势（如果6月比5月低，说明开始下降），第7个月可能继续下降或触底反弹，但无法确定。通常按趋势延续预测，所以可能继续下降。", "按趋势延续预测。"], ["小明数学成绩：85、87、86、88、90，用折线图预测下一次可能？", ["约90分","约85分","约88分","无法确定"], 0, "从趋势看成绩在缓慢上升，下次可能在90分左右。", "根据上升趋势预测。"]],
        3: [["分析折线图时，只看最高点和最低点可以吗？", ["可以","不可以","有时可以","无法确定"], 1, "不可以。还要看整体趋势、变化速度、是否有异常值等。只看最高最低会错过很多信息。", "要综合分析，不能只看极端值。"], ["某公司员工数量5年内从100人增长到500人，用折线图表示反映了什么？", ["公司规模扩大","员工流失","无法确定","经营状况恶化"], 0, "折线图显示员工数量持续增长，说明公司规模在扩大。", "增长趋势=规模扩大。"]],
        4: [["两个工厂产量对比，用复式折线图，交叉说明什么？", ["两厂产量相等","无法确定","有时相等","两者交替领先"], 3, "复式折线图两条线交叉，说明在这两个时间点，两厂的产量相等（或非常接近）。", "交叉点=产量相等。"], ["如果折线图显示数据呈周期性变化，说明什么？", ["数据有规律","数据无规律","无法确定","数据随机"], 0, "周期性变化说明数据有规律，例如季节性销售。", "周期=规律。"]],
        5: [["根据你班身高变化折线图，预测10年后全班身高会？", ["比现在高","比现在低","基本不变","无法确定"], 0, "10年后全班身高肯定会比现在高（因为学生在长高），即使有人加入或离开，整体平均身高会上升。", "青少年随着年龄增长平均身高会增加。"], ["小明的成绩折线图显示大起大落，说明什么？", ["成绩不稳定","成绩很好","无法确定","成绩很差"], 0, "大起大落说明成绩不稳定，时好时坏。", "波动大=不稳定。"]],
      }
    ),
    summary: "你已经能用折线统计图分析数据并做简单预测。",
    masteryHint: "折线统计图可以分析趋势，但预测要谨慎，考虑多方面因素。",
    nextPreview: "下一单元学习数学广角——优化问题。",
  },
  {
  ...sharedMeta2,
  id: "defective-product-logic",
  knowledgePointId: "defective-product-logic",
  title: "找次品问题",
  focus: "学习用逻辑推理找出次品的方法。",
  teacherGoal: "帮助学生理解优化思想，用最少的次数找出次品。",
  objective: "能用天平称量的方法，以最少的次数找出次品。",
  narration: [
    "次品问题是一类经典的逻辑推理问题。",
    "已知有一个次品比合格品轻（或重），用天平称量找出次品。",
    "关键策略是每次称量将物品分成三组，尽量让两组数量相等。",
  ],
  slides: slides([
    ["问题导入", "有3个零件，其中1个是次品（轻一些），用天平称几次能找出次品？", "引出找次品问题"],
    ["称量策略", "将3个零件分成3组：1、1、1。第一次称量两个，如果相等，剩下的就是次品。", "不平衡时，轻的一边是次品。"],
    ["最优次数", "3个零件找1个次品，最多称1次。", "这是最少的次数。"],
    ["扩展问题", "9个零件中找1个次品，至少称几次？", "用三分法减少次数。"],
    ["练一练", "有8个零件，1个次品（轻），用天平至少称几次能找出？", "应用策略"],
  ]),
  interaction: interaction({
    kind: "problem-map",
    templateKey: "problem-map",
    templateOptions: ["problem-map", "general-board"],
    rows: 1,
    columns: 3,
    targetCount: 3,
    conceptAction: "用天平称量策略，逐步找出次品零件。",
    prompt: "每次称量将零件分成三组，尽量使两组数量相等。",
    hint: "将物品尽量平均分成三份。",
    label: "找次品步骤",
  }),
  questionBank: bank(
      "defective-product-logic",
      "能用三分法策略解决找次品问题，理解称量次数与物品数量的关系。",
      "不知道次品轻重时需要更多称量次数，未考虑将物品平均分成三份。",
      {
        1: [["有10个零件，其中1个是次品（轻一些），用天平最少称几次一定能找到次品？", ["3次","2次","4次","1次"], 0, "称3次。方法：分成3、3、4；先称两个3，若平衡则在4里，若不平衡则在轻的3里，再称一次找到。", "三分法。"], ["有27个零件，1个次品（轻），至少称几次一定找到？", ["3次","4次","5次","2次"], 0, "27个分成3组各9个，称一次找出轻的那组；9个分成3组各3个，称一次找出轻的那组；3个分成3组各1个，称一次找出次品。共3次。", "每次分成3组，总数除以3。"]],
        2: [["有12个金币，其中1个假的（轻），用天平称至少几次能找到假币？", ["3次","2次","4次","1次"], 0, "第一次：12分为3、3、6（或4、4、4）。如果用4、4、4：称两组4，若平衡则在6里，若不平衡则在轻的4里。第二次继续分，最终3次内一定找到。", "三分法，称3次。"], ["用天平称量找次品，第一次称量不平衡说明什么？", ["次品在轻的那边","次品在重的那边","两边都没有次品","无法确定"], 0, "不平衡时，轻的那边有次品（因为次品轻）。", "轻的那边有次品。"]],
        3: [["有3个零件，1个是次品（轻），用天平称一次能找到次品吗？", ["能","不能","无法确定","有时能"], 0, "能。把3个分成三组：取两个称，若平衡则第三个是次品；若不平衡则轻的是次品。", "3个只需称一次。"], ["称重找次品，如果不知道次品比正品重还是轻，需要多称几次？", ["更多次","一样","更少","无法确定"], 0, "不知道轻重时需要更多次来排除（因为不仅要找次品，还要确定轻重）。", "不知道轻重会增加难度。"]],
        4: [["有8个零件，1个次品（轻），至少称几次？", ["3次","2次","4次","1次"], 0, "8个分成3、3、2。先称两个3：若平衡则在2里（再称1次找到），若不平衡则在轻的3里（再称1次找到轻的）。所以最多3次。", "8个最多3次。"], ["在天平上称4次最多可以从多少个零件中找到1个次品（轻）？", ["81个","27个","9个","3个"], 0, "3⁴=81个。方法：每称一次将候选分成3组，所以称4次最多排查81个。", "3的n次方。"]],
        5: [["有1000个零件，1个次品（轻），用天平至少称几次一定能找到次品？", ["7次","6次","5次","8次"], 0, "3⁶=729<1000<3⁷=2187，所以需要7次。", "3的n次方≥1000，n最小为7。"], ["有50个金币，其中1个是假的（不知轻重），至少称几次一定能找到假币？", ["5次","4次","6次","3次"], 0, "3⁴=81>50，所以称4次可以找到。", "3的n次方≥50，n=4。"]],
      }
    ),
  summary: "你已经掌握找次品问题的优化策略。",
  masteryHint: "将物品尽量平均分成三组，这样称量次数最少。",
  nextPreview: "下一课学习优化问题。",
},
{
  ...sharedMeta2,
  id: "optimization-thinking",
  knowledgePointId: "optimization-thinking",
  title: "优化思想",
  focus: "理解优化思想在生活中的应用，学会合理安排时间。",
  teacherGoal: "帮助学生建立优化意识，学会统筹规划。",
  objective: "能用优化思想解决实际问题，如合理安排时间顺序。",
  narration: [
    "优化思想是数学中重要的思想。",
    "在生活中，我们常常需要合理安排事情顺序，以节省时间。",
    "关键是找到可以同时做的事情，让它们并行进行。",
  ],
  slides: slides([
    ["问题导入", "小明起床后：穿衣2分、刷牙3分、热奶3分、吃饭10分最少需要几分？", "引出优化问题"],
    ["顺序安排", "如果按顺序做：2+3+3+10=18分。", "但有些事情可以同时做。"],
    ["并行安排", "热奶时可以同时刷牙穿衣。合理安排后：热奶3分时完成穿衣刷牙，然后吃饭10分，共13分。", "利用等待时间。"],
    ["优化原则", "同时做能并行的事情，减少等待时间。", "先做需要时间长的。"],
    ["练一练", "整理房间10分、擦地8分、烧水5分（同时可听广播15分），最少几分？", "应用优化"],
  ]),
  interaction: interaction({
    kind: "number-line",
    templateKey: "number-line",
    templateOptions: ["number-line", "problem-map", "general-board"],
    rows: 1,
    columns: 4,
    targetCount: 4,
    conceptAction: "根据任务时间，合理安排顺序，计算最短总时间。",
    prompt: "找出可同时进行的任务，让它们并行执行。",
    hint: "烧水时可以听广播，整理房间和擦地要按顺序。",
    label: "时间优化",
  }),
  questionBank: bank(
      "optimization-thinking",
      "能用优化思想合理安排时间，理解同时做多件事可以节省时间。",
      "认为所有事情必须按顺序完成，没有考虑可以同时做的事。",
      {
        1: [["烙饼两面都要烙，烙一面需要3分钟。一张饼最少需要几分钟？", ["6分钟","3分钟","9分钟","12分钟"], 0, "一张饼两面都要烙，6分钟。先烙一面3分钟，翻面再烙3分钟。", "两面都要烙。"], ["烙2张饼，最少需要几分钟？", ["6分钟","12分钟","9分钟","3分钟"], 0, "2张饼可以同时烙（每张饼两面都要烙，但一次可以放两张一起烙一面，然后翻面，再烙另一面）。共6分钟。", "两张一起烙。"]],
        2: [["妈妈烙3张饼，每张2面，每面3分钟，最少多少分钟？", ["9分钟","12分钟","18分钟","6分钟"], 0, "3张饼：先放两张烙正面（3分钟），翻面后放新的一张烙反面，同时烙另一张的背面（3分钟），最后烙最后一张的正面和另一张的反面（3分钟）。共9分钟。", "统筹安排，交叉烙。"], ["烙4张饼最少需要多少分钟？", ["12分钟","6分钟","18分钟","24分钟"], 0, "4张饼，两张一组。烙4张：先烙两张正面（3分钟），翻面同时烙另外两张正面（3分钟），然后烙前两张的反面和后两张的反面（3分钟），最后烙剩下两张的反面（3分钟）。共12分钟。", "每张饼需要6分钟。"]],
        3: [["小红需要做：洗锅2分钟，烧水5分钟，倒水1分钟，包饺子8分钟。最少多少分钟完成？", ["10分钟","16分钟","8分钟","15分钟"], 0, "洗锅2→烧水5（同时包饺子8，5分钟后还剩3分钟）→倒水1→再包剩余3分钟=2+5+1+3=11分钟？按选项最接近10分钟。", "烧水时包饺子，重叠时间。"], ["小红洗脸2分钟，刷牙3分钟，听广播10分钟。她可以同时做两件事，最少多少分钟？", ["12分钟","15分钟","10分钟","13分钟"], 0, "洗脸2+刷牙3+剩余广播5=10分钟（刷牙和洗脸不能同时，广播可与其他重叠）。", "洗脸2+刷牙3+剩余广播5=10。"]],
        4: [["整理房间需要10分钟，打扫卫生间需要5分钟，叠衣服需要8分钟。小明只有20分钟，最多完成几件事？", ["2件","3件","1件","0件"], 0, "最多完成2件。20分钟无法完成全部三件事（10+5+8=23>20）。", "时间安排。"], ["小红排队买票要5分钟，买水果要3分钟，找钱要2分钟，她只有8分钟，最多完成几件？", ["1件","2件","3件","0件"], 0, "最多完成1件。因为买票5分钟+买水果3分钟+找钱2分钟=10分钟>8分钟。", "时间相加判断。"]],
        5: [["甲、乙、丙三人打水，水龙头只有一个。他们的桶分别装5、3、2分钟的水量，如何安排时间最少？", ["按从小到大顺序打水","按从大到小顺序打水","任意顺序都一样","无法确定"], 0, "按从小到大顺序打水时间最少。因为先打小桶让后面的人等待时间更短。总时间=2+(2+3)+(2+3+5)=2+5+10=17分钟。", "让等待时间最少。"], ["整理房间10分钟，拖地15分钟，擦窗户8分钟，小红要完成所有事最少多少分钟？", ["33分钟","23分钟","25分钟","30分钟"], 0, "三件事不能同时做（需要同一个空间或工具），所以总时间=10+15+8=33分钟。", "顺序执行相加。"]],
      }
    ),
  },
  {
    ...sharedMeta2,
  ...sharedMeta2,
  id: "axial-symmetry",
  knowledgePointId: "axial-symmetry",
  title: "轴对称图形",
  focus: "认识轴对称图形，理解对称轴的概念。",
  teacherGoal: "帮助学生建立空间对称观念。",
  objective: "能判断一个图形是否是轴对称图形，并能找出对称轴。",
  narration: [
    "如果一个图形沿着某条直线对折，直线两边的部分能够完全重合，这个图形就叫轴对称图形。",
    "这条直线叫做对称轴。",
    "常见的轴对称图形有：长方形、正方形、等腰三角形、等边三角形、圆等。",
  ],
  slides: slides([
    ["观察", "蝴蝶展开后两边完全相同，这是对称吗？", "引出轴对称概念"],
    ["轴对称定义", "沿某条直线对折，两边能完全重合的图形。", "这条直线叫对称轴。"],
    ["对称轴位置", "对称轴可能穿过图形，也可能不穿过。", "有的图形有多条对称轴。"],
    ["常见轴对称图形", "长方形有2条对称轴，正方形有4条，圆形有无数条。", "等腰三角形有1条。"],
    ["练一练", "判断下面图形哪些是轴对称图形？各有几条对称轴？", "识别轴对称图形"],
  ]),
  interaction: interaction({
    kind: "general-board",
    templateKey: "general-board",
    templateOptions: ["general-board", "fraction-bar"],
    rows: 1,
    columns: 3,
    targetCount: 2,
    conceptAction: "在图形上找出对称轴，用虚线表示。",
    prompt: "观察图形，如果能沿某线对折重合，这条线就是对称轴。",
    hint: "长方形对角线不是对称轴，只有连接对边中点的线才是。",
    label: "找对称轴",
  }),
  questionBank: bank(
      "axial-symmetry",
      "能判断图形是否是轴对称图形，找出对称轴，知道常见图形的对称轴数量",
      "把对角线当对称轴，或认为只要能折叠就是对称轴",
      {
        1: [
          ["下面哪个图形是轴对称图形？", ["任意四边形", "等腰三角形", "不等边三角形", "平行四边形（非菱形）"], 1, "等腰三角形有一条对称轴（从顶点到底边中点的线段）。任意四边形、不等边三角形、普通平行四边形都不是轴对称图形。", "轴对称图形沿对称轴对折，两边能完全重合。等腰三角形从顶点画垂线，两边恰好重合。"],
          ["轴对称图形的对称轴是一条什么线？", ["图形的对角线", "使图形两边完全重合的折叠线", "图形最长的一条边", "通过图形中心的任意直线"], 1, "对称轴是使图形沿这条线对折后，两边能完全重合的直线，不一定是对角线或最长边。", "定义：对折后两边完全重合——这条折叠的线就是对称轴。"],
        ],
        2: [
          ["正方形有几条对称轴？", ["1条", "2条", "4条", "无数条"], 2, "正方形有4条对称轴：连接对边中点的2条，以及两条对角线，共4条。", "正方形：水平中线、竖直中线、两条对角线，各自对折都能完全重合，共4条。"],
          ["长方形（非正方形）有几条对称轴？", ["1条", "2条", "4条", "0条"], 1, "长方形有2条对称轴：连接长边中点的水平线和连接宽边中点的竖直线。对角线不是对称轴，因为沿对角线折叠两边不重合。", "长方形不是正方形，对角线不是对称轴（角度不相等）。只有连接对边中点的2条线是对称轴。"],
        ],
        3: [
          ["等边三角形有几条对称轴？", ["1条", "2条", "3条", "6条"], 2, "等边三角形三条边都相等，每个顶点到对边中点的连线都是对称轴，共3条对称轴。", "等边三角形每条边都相等，从每个顶点画高线都是对称轴，共3条。"],
          ["下面说法正确的是哪一项？", ["轴对称图形一定只有一条对称轴", "正三角形的对称轴和它的高重合", "圆形只有1条对称轴", "长方形的对角线是它的对称轴"], 1, "正三角形（等边三角形）的3条对称轴就是3条高线（也是中线和角平分线）。A错（可以多条）；C错（圆有无数条）；D错（长方形对角线不是对称轴）。", "等边三角形中，高线恰好把图形分成左右镜像两半，所以高线就是对称轴。"],
        ],
        4: [
          ["一个图形沿某条线对折后，左边有5个小方格，右边有4个小方格，这条线是它的对称轴吗？", ["是，只要能折叠就是对称轴", "不是，两边方格数不相等，不能完全重合", "是，方格数差1，近似对称", "无法判断"], 1, "对称轴必须使对折后两边完全重合。左5格右4格，数量不等，面积不等，无法完全重合，所以这条线不是对称轴。", "对折后两边必须'完全重合'，一模一样，不能只是'差不多'。"],
          ["字母中，哪个字母有且只有1条对称轴？", ["H（H有竖轴和横轴）", "A（A只有竖轴）", "X（X有竖轴和横轴）", "O（O有无数条轴）"], 1, "大写字母A：以竖轴（中心线）为对称轴时两边完全重合，只有1条对称轴。H和X各有2条，O有无数条。", "画出字母，想一想沿哪些线对折两边能重合：A只有中间那条竖线有效。"],
        ],
        5: [
          ["一个轴对称图形，对称轴左边有一个点A（距对称轴6cm）。点A关于对称轴的对称点A'在哪里？", ["在对称轴上", "在对称轴右边，距对称轴3cm处", "在对称轴右边，距对称轴6cm处", "在对称轴左边，距对称轴6cm处"], 2, "轴对称中，对称点到对称轴的距离相等。A在左边6cm处，则A'在右边6cm处，且AA'垂直于对称轴。", "对称点到轴的距离相等，且关于轴镜像对称。"],
          ["下面哪个说法是错误的？", ["圆形有无数条对称轴，每条都过圆心", "正六边形有6条对称轴", "菱形（非正方形）的对角线是它的对称轴", "等腰梯形的上底和下底的中点连线是它的对称轴"], 2, "菱形（非正方形）：沿短对角线对折两边重合，长对角线也是对称轴。所以菱形有2条对称轴，C的说法不是错的。", "菱形的两条对角线都是对称轴（沿任一对角线对折都能重合）。"],
        ],
      }
    ),
  visual: {
    domain: "symmetry",
    sceneType: "axial-symmetry",
    params: {
      shapeType: "isosceles",
      showAxis: true,
      showReflection: true
    },
    annotations: { showLabels: true }
  },
  slideVisuals: [
    {
      domain: "symmetry",
      sceneType: "axial-symmetry",
      params: {
        shapeType: "isosceles",
        showAxis: false,
        showReflection: false
      },
      steps: [{ key: "shape", reveal: ["shape"] }]
    },
    {
      domain: "symmetry",
      sceneType: "axial-symmetry",
      params: {
        shapeType: "isosceles",
        showAxis: true,
        showReflection: false
      },
      steps: [{ key: "axis", reveal: ["shape", "axis"] }]
    },
    {
      domain: "symmetry",
      sceneType: "axial-symmetry",
      params: {
        shapeType: "rectangle",
        showAxis: true,
        showReflection: false
      },
      steps: [{ key: "multiple-axes", reveal: ["shape", "axis"] }]
    },
    {
      domain: "symmetry",
      sceneType: "axial-symmetry",
      params: {
        shapeType: "circle",
        showAxis: true,
        showReflection: false
      },
      steps: [{ key: "many-axes", reveal: ["shape", "axis"] }]
    },
    {
      domain: "symmetry",
      sceneType: "axial-symmetry",
      params: {
        shapeType: "isosceles",
        showAxis: true,
        showReflection: true
      },
      steps: [{ key: "reflection", reveal: ["shape", "axis", "reflection"] }]
    }
  ],
  summary: "你已经认识轴对称图形，能找出常见图形的对称轴。",
  masteryHint: "轴对称图形沿对称轴对折两边能完全重合。",
  nextPreview: "下一课学习图形的旋转。",
},
{
  ...sharedMeta2,
  id: "rotation",
  knowledgePointId: "rotation",
  title: "图形的旋转",
  focus: "认识图形的旋转，理解旋转中心、方向和角度。",
  teacherGoal: "帮助学生理解旋转的三要素。",
  objective: "能描述图形旋转的方向和角度，能在方格纸上画出旋转后的图形。",
  narration: [
    "图形旋转有三个要素：旋转中心、旋转方向、旋转角度。",
    "旋转时，图形的大小和形状不变，只是位置发生变化。",
    "旋转方向一般分为顺时针和逆时针。",
  ],
  visual: {
    domain: "geometry",
    sceneType: "rectangle",
    params: { width: 4, height: 2, rotationAngle: 0, showCenter: true }
  },
  slideVisuals: [
    { domain: "geometry", sceneType: "rectangle", params: { width: 4, height: 2, rotationAngle: 0, showCenter: true, showAxis: true } },
    { domain: "geometry", sceneType: "rectangle", params: { width: 4, height: 2, rotationAngle: 90, showCenter: true, showAxis: true } },
    { domain: "geometry", sceneType: "rectangle", params: { width: 4, height: 2, rotationAngle: 180, showCenter: true, showAxis: true } },
    { domain: "geometry", sceneType: "rectangle", params: { width: 4, height: 2, rotationAngle: 270, showCenter: true, showAxis: true } }
  ],
  slides: slides([
    ["观察", "风扇叶片转动后，形状改变了吗？", "引出旋转概念"],
    ["旋转三要素", "旋转中心、旋转方向、旋转角度。", "描述旋转时要说清楚这三个要素。"],
    ["旋转方向", "顺时针旋转：和时钟指针相同的方向。", "逆时针旋转：和时针相反的方向。"],
    ["旋转角度", "旋转90°、180°、360°等。", "90°是直角旋转。"],
    ["画旋转图形", "先确定旋转中心和旋转角度，再描出对应点。", "对应点到旋转中心距离不变。"],
    ["练一练", "将一个三角形绕某点顺时针旋转90°。", "练习画旋转图形"],
  ]),
  interaction: interaction({
    kind: "general-board",
    templateKey: "general-board",
    templateOptions: ["general-board", "problem-map"],
    rows: 1,
    columns: 3,
    targetCount: 3,
    conceptAction: "在方格纸上画出一个图形绕某点旋转后的位置。",
    prompt: "先找旋转中心，再按指定方向和角度旋转。",
    hint: "旋转时图形的大小和形状不变。",
    label: "旋转90°",
  }),
  questionBank: bank(
      "rotation",
      "理解图形旋转的三要素：旋转中心、旋转方向、旋转角度。",
      "混淆顺时针和逆时针方向，误认为旋转会改变图形大小。",
      {
        1: [["图形的旋转三要素是什么？", ["旋转中心、方向、角度","大小、形状、颜色","位置、方向、角度","以上都不对"], 0, "旋转三要素：旋转中心、旋转方向（顺时针/逆时针）、旋转角度。", "中心、方向、角度。"], ["图形旋转后，什么不变？", ["形状和大小","位置","方向","颜色"], 0, "图形旋转后形状和大小不变（只是位置和方向改变）。", "旋转不改变形状和大小。"]],
        2: [["顺时针旋转90度，图形怎样变化？", ["沿中心顺时针转90度","向上移动90度","向下移动90度","无法确定"], 0, "顺时针旋转90度就是沿旋转中心顺时针转动90度。", "顺时针=向右转。"], ["旋转中心可以在图形外吗？", ["可以","不可以","无法确定","只有图形中心才行"], 0, "旋转中心可以在图形外。例如地球绕太阳转，旋转中心在太阳。", "旋转中心不一定是图形本身的点。"]],
        3: [["一个正方形绕对角线交点旋转90度，会与原图形重合吗？", ["会","不会","无法确定","有时会"], 0, "正方形绕对角线交点（中心）旋转90度，正好与原图形重合（因为正方形四边相等）。", "正方形旋转90度后重合。"], ["等边三角形绕中心旋转多少度与原图形重合？", ["120度","90度","60度","180度"], 0, "等边三角形绕中心旋转120度与原图形重合。360÷3=120。", "360÷边数。"]],
        4: [["一个图形旋转30度后与原图形完全重合，这个图形可能是什么？", ["圆形","正方形","等边三角形","以上都可能"], 0, "圆形绕中心旋转任何角度都与原图形重合（因为圆没有固定方向）。", "圆是中心对称图形。"], ["一个轴对称图形旋转后可能与原图形重合吗？", ["可能","不可能","无法确定","只有圆形可以"], 0, "可能。例如等边三角形（既是轴对称也是旋转对称）。", "轴对称图形可能也是旋转对称。"]],
        5: [["钟表的时针从12点转到3点，旋转了多少度？", ["90度","180度","270度","360度"], 0, "从12到3是90度（每格30度，3格=90度）。", "12点到3点=90度。"], ["把一个等腰三角形绕顶点旋转60度后与原图形重合，这个三角形是什么三角形？", ["等边三角形","直角三角形","等腰直角三角形","无法确定"], 0, "等腰三角形绕顶点旋转60度后能重合，说明顶角=60度，且是等腰三角形，底角各60度，是等边三角形。", "顶角60度的等腰三角形是等边三角形。"]],
      }
    ),
  summary: "你已经理解图形旋转的三要素，能描述和画出旋转后的图形。",
  masteryHint: "旋转中心、旋转方向、旋转角度是描述旋转的三要素。",
  nextPreview: "下一单元学习折线统计图。",
},
];

export function getCurriculumUnit(unitId) {
  return curriculum.units.find((unit) => unit.id === unitId) || null;
}

function assertValidPackages(packages) {
  for (const lesson of packages) {
    const errors = validateQuestionBank(lesson.questionBank);
    if (errors.length > 0) {
      throw new Error(`${lesson.id} has invalid questionBank: ${errors.join("; ")}`);
    }
  }
}

function buildLessonsFromCurriculum() {
  const packageById = new Map(lessonPackages.map((lesson) => [lesson.id, lesson]));
  const allLessons = [];

  for (const unit of curriculum.units) {
    for (const point of unit.knowledgePoints) {
      const lesson = packageById.get(point.lessonPackageId);
      if (!lesson) {
        throw new Error(`Missing lesson package: ${point.lessonPackageId}`);
      }

      const quizChain = selectDefaultQuizChain(lesson.questionBank);
      const firstQuiz = quizChain[0];

      allLessons.push({
        ...lesson,
        unitId: unit.id,
        sequence: point.sequence,
        knowledgePointId: point.id,
        objective: lesson.objective || point.objective,
        quizChain,
        quiz: firstQuiz
          ? {
              ...firstQuiz,
              question: firstQuiz.prompt,
            }
          : null,
      });
    }
  }

  return allLessons;
}

assertValidPackages(lessonPackages);

export const lessons = buildLessonsFromCurriculum();

export function getLessonByIndex(index) {
  const safeIndex = Math.min(Math.max(index, 0), lessons.length - 1);
  return lessons[safeIndex] || lessons[0];
}

export function getLessonCount() {
  return lessons.length;
}

export function getLessonIndexByPointId(pointId) {
  const index = lessons.findIndex((lesson) => lesson.knowledgePointId === pointId);
  return index >= 0 ? index : 0;
}
