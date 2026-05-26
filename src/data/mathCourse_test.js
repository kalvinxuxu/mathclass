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
  const type = data[5] || "choice";
  const base = {
    id: `${prefix}-${difficulty}-${index + 1}`,
    difficulty,
    difficultyLabel: difficultyLabels[difficulty],
    skillTarget,
    misconception,
    type,
  };

  if (type === "fill-blank") {
    return {
      ...base,
      prompt: data[0],
      options: [],
      answerIndex: 0,
      explanation: data[3] || "",
      retryHint: data[4] || "",
      interaction: data[6] || {},
      correctAnswer: data[6]?.correctAnswer || [],
    };
  }

  if (type === "connection") {
    return {
      ...base,
      prompt: data[0],
      options: [],
      answerIndex: 0,
      explanation: data[3] || "",
      retryHint: data[4] || "",
      interaction: data[6] || {},
    };
  }

  // Default: choice type
  return {
    ...base,
    prompt: data[0],
    options: data[1],
    answerIndex: data[2],
    explanation: data[3],
    retryHint: data[4],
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
    summary: "你已经能从单位“1”、平均分、分子和分母理解分数。",
    masteryHint: "记住：分母表示平均分成几份，分子表示取了几份。",
    nextPreview: "下一课学习分数与除法。",
    visual: { type: "process", data: { steps: [{ label: "确定整体", description: "把一个整体看作单位1" }, { label: "平均分", description: "把单位1平均分成几份" }, { label: "写分母", description: "分母表示总份数" }, { label: "取份数", description: "分子表示取了其中的几份" }] } },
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
    summary: "你已经知道除法和分数可以互相表示。",
    masteryHint: "记住：被除数作分子，除数作分母，除数不能为 0。",
    nextPreview: "下一课学习真分数和假分数。",
    visual: { type: "process", data: { steps: [{ label: "被除数", description: "被除数写在分子位置" }, { label: "除号变分数线", description: "除号变成分数线" }, { label: "除数", description: "除数写在分母位置，除数不能为 0" }] } },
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
    summary: "你已经能用分子和分母的大小关系判断真分数和假分数。",
    masteryHint: "真分数小于 1，假分数大于或等于 1。",
    nextPreview: "下一课学习分数的基本性质。",
    visual: { type: "process", data: { steps: [{ label: "看分子", description: "分子与分母比较" }, { label: "比1小", description: "分子小于分母是真分数" }, { label: "比1大", description: "分子大于或等于分母是假分数" }, { label: "等于1", description: "分子等于分母时等于1" }] } },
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
    summary: "你已经理解分数大小不变的核心条件。",
    masteryHint: "分子和分母必须同时乘或除以同一个不为 0 的数。",
    nextPreview: "下一课学习约分。",
    visual: { type: "process", data: { steps: [{ label: "找公因数", description: "分子和分母同时除以的数" }, { label: "同时除", description: "分子分母一起变化" }, { label: "写等值分数", description: "得到与原分数相等的数" }, { label: "检查最简", description: "直到只有公因数1" }] } },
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
    summary: "你已经知道通分是把异分母分数变成同分母分数。",
    masteryHint: "通分要找公分母，并用基本性质保持大小不变。",
    nextPreview: "下一课学习分数和小数的互化。",
    visual: { type: "process", data: { steps: [{ label: "找公分母", description: "两个分母的最小公倍数" }, { label: "分子变化", description: "分子分母同时乘" }, { label: "写等值分数", description: "分母变成相同" }, { label: "比较大小", description: "分母相同后直接比分子" }] } },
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
    visual: { type: "process", data: { steps: [{ label: "分数化小数", description: "分子除以分母" }, { label: "小数化分数", description: "看小数位数确定分母" }, { label: "约分", description: "得到最简分数" }, { label: "互化完成", description: "两种形式表示同一个数" }] } },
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
    visual: { type: "process", data: { steps: [{ label: "末位对齐", description: "小数乘法竖式计算要点" }, { label: "按整数算", description: "把因数扩大成整数" }, { label: "数小数位", description: "两个因数共有几位小数" }, { label: "点小数点", description: "积的小数位数等于因数位数之和" }] } },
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
    visual: { type: "process", data: { steps: [{ label: "交换律", description: "a×b = b×a" }, { label: "结合律", description: "(a×b)×c = a×(b×c)" }, { label: "分配律", description: "(a+b)×c = a×c + b×c" }, { label: "凑整计算", description: "利用定律使计算简便" }] } },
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
    visual: { type: "process", data: { steps: [{ label: "读题", description: "理解题目中的数量关系" }, { label: "列式", description: "列出乘法算式" }, { label: "计算", description: "注意小数位数" }, { label: "检验", description: "逆运算验证结果" }] } },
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
    questionBank: bank("direction-description", "根据方向和距离描述和确定位置", "方向描述不准确或角度测量错误", {
      1: [
        ["北偏东 30° 是从正北向哪个方向偏？", ["正东", "正南", "正西", "无法确定"], 0, "北偏东就是从正北偏向正东。", "偏的箭头指向东。"],
        ["东偏南 45° 和南偏东 45° 相同吗？", ["相同", "不同", "无法判断", "可能相同"], 0, "东偏南 45° 和南偏东 45° 都是正东南方向。", "偏的角度相同则方向相同。"],
      ],
      2: [
        ["小明看小芳的方向是北偏东 30°，那么小芳看小明的方向是？", ["南偏西 30°", "南偏东 30°", "北偏西 30°", "无法确定"], 0, "两人方向相反。", "方向相反，角度相同。", { visual: { domain: "direction", sceneType: "direction-basic", params: { route: [{ heading: "NE", angle: 30, distance: 2, label: "小芳" }, { heading: "SW", angle: 30, distance: 2, label: "小明" }] } } }],
        ["学校在超市的北偏东 60°方向，距离 200 米，学校在超市的什么方向？", ["南偏西 60°", "北偏东 60°", "南偏东 60°", "无法确定"], 0, "从超市看学校方向相反。", "互换位置后方向相反。"],
        ["在比例尺 1:10000 的地图上，3 厘米代表实际距离多少米？", ["300 米", "30 米", "3000 米", "100 米"], 0, "3×10000=30000 厘米=300 米。", "注意单位换算。"],
      ],
      3: [
        ["判断：北偏东 30° 也可以说成东偏北 60°。", ["对", "错", "无法判断", "不确定"], 0, "两个方向夹角相同。", "北和东之间的夹角是 90°。"],
        ["A 在 B 的北偏东 40°方向，那么 B 在 A 的什么方向？", ["南偏西 40°", "北偏西 40°", "南偏东 40°", "无法确定"], 0, "方向相反，角度不变。", "相对方向角度相同。"],
        ["描述方向时，一定要说偏东还是偏西吗？", ["是，要说清楚偏哪一侧", "不一定", "只需要说度数", "无法确定"], 0, "必须说清楚是偏东还是偏西。", "方向描述要完整。"],
      ],
      4: [
        ["从 A 点看 B 点的方向是北偏西 30°，如果从 B 点看 A 点，角度应该是？", ["南偏东 30°", "北偏东 30°", "南偏西 30°", "无法确定"], 0, "方向相反，角度相同。", "相对两点方向相反。"],
        ["在方位图上，北偏东 45°、南偏东 45°、北偏西 45°、南偏西 45° 把平面分成几个象限？", ["4 个", "8 个", "2 个", "无法确定"], 0, "四个方向各成一个象限。", "四个方向两两组合。"],
      ],
      5: [
        ["某船从 A 港出发，向北偏东 30°方向航行 100 千米到达 B 港，再向南偏西 30°方向航行 100 千米到达 C 港，C 港在 A 港的什么方向？", ["正东方向", "正南方向", "正西方向", "无法确定"], 0, "两次偏转角度相同方向相反，会回到正东方向。", "分析两次航行的综合效果。"],
        ["为什么确定位置时需要方向和距离两个条件？", ["因为只有方向无法确定距离，只有距离无法确定方向", "因为一个条件不够", "因为地图需要", "无法确定"], 0, "方向和距离缺一不可。", "只有方向会形成射线，只有距离会形成圆。"],
      ],
    }),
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