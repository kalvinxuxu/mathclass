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
  return {
    id: `${prefix}-${difficulty}-${index + 1}`,
    difficulty,
    difficultyLabel: difficultyLabels[difficulty],
    skillTarget,
    misconception,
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
  id: "renjiao-grade5-volume1",
  publisher: "人教版",
  subject: "math",
  grade: 5,
  volume: "上册",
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
        { id: "decimal-multiplication-law", title: "乘法运算定律", sequence: 3, objective: "理解并应用乘法交换律、结合律和分配律。", lessonPackageId: "decimal-multiplication-law" },
        { id: "decimal-multiplication-application", title: "小数乘法的应用", sequence: 4, objective: "能用小数乘法解决实际问题。", lessonPackageId: "decimal-multiplication-application" },
      ],
    },
    {
      id: "position-and-direction",
      title: "位置与方向",
      sequence: 3,
      overview: "学会在平面上表示位置，理解方向和距离的关系。",
      knowledgePoints: [
        { id: "position-description", title: "用数对表示位置", sequence: 1, objective: "能用数对表示平面上点的位置。", lessonPackageId: "position-description" },
        { id: "direction-and-distance", title: "方向与距离", sequence: 2, objective: "能根据方向和距离确定位置。", lessonPackageId: "direction-and-distance" },
        { id: "position-application", title: "位置与方向的应用", sequence: 3, objective: "能用位置与方向的知识解决实际问题。", lessonPackageId: "position-application" },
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
  ],};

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
      4: [["判断：分子加 2，分母也加 2，分数大小不变。", ["错", "对", "只对真分数成立", "只对假分数成立"], 0, "基本性质是同时乘或除，不是同时加。", "不要把加法当成基本性质。"], ["12/16 和 3/4 是否相等？", ["相等", "不相等", "无法判断", "只有约分后不等"], 0, "12/16 分子分母同时除以 4 得到 3/4。", "找它们是否能同时除以同一个数。"]],
      5: [["小明把 2/3 变成 4/5，说分子分母都变大了所以相等。对吗？", ["不对，不是同时乘同一个数", "对", "只要变大就相等", "无法判断"], 0, "2 到 4 是乘 2，3 到 5 不是乘 2。", "变化必须是同一个乘数。"], ["为什么 5/10、1/2、3/6 可以表示同样大小？", ["都能转化为 1/2", "分子都比分快", "分母都是偶数", "数字都不同"], 0, "它们都可以用基本性质转化为 1/2。", "尝试约分到最简形式。"]],
    }),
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
  const unit = getCurriculumUnit("fraction-meaning-and-properties");

  return unit.knowledgePoints.map((point) => {
    const lesson = packageById.get(point.lessonPackageId);
    if (!lesson) {
      throw new Error(`Missing lesson package: ${point.lessonPackageId}`);
    }

    const quizChain = selectDefaultQuizChain(lesson.questionBank);
    const firstQuiz = quizChain[0];

    return {
      ...lesson,
      sequence: point.sequence,
      objective: lesson.objective || point.objective,
      quizChain,
      quiz: firstQuiz
        ? {
            ...firstQuiz,
            question: firstQuiz.prompt,
          }
        : null,
    };
  });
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
