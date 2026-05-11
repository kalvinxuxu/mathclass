import { createInteractionConfig } from "../utils/interactionBoard.js";

const interaction = (config) => createInteractionConfig(config);

export const lessons = [
  {
    id: "fractions-meaning",
    grade: 4,
    subject: "math",
    title: "分数的意义",
    focus: "理解整体、平均分和分子分母的关系。",
    teacherGoal: "学会看懂 3/8 这样的分数写法。",
    narration: [
      "我们先看一个真实场景：把一个蛋糕平均分成 8 份。",
      "如果你吃了其中 3 份，就可以用 3/8 表示。",
      "分母告诉我们平均分成几份，分子告诉我们取了几份。",
    ],
    slides: [
      {
        title: "生活中的分数",
        body: "把一个蛋糕平均分成 8 份，吃掉 3 份，就是 3/8。",
        note: "先平均分，再决定取几份。",
      },
      {
        title: "分母和分子",
        body: "分母表示整体被平均分成几份，分子表示取了几份。",
        note: "先看分母，再看分子。",
      },
      {
        title: "常见错误",
        body: "如果没有平均分，就不能直接写成分数。",
        note: "分数一定和“平均分”有关。",
      },
    ],
    interaction: interaction({
      kind: "fraction-bar",
      templateKey: "fraction-bar",
      templateOptions: ["fraction-bar", "number-line", "general-board"],
      rows: 1,
      columns: 8,
      targetCount: 3,
      prompt: "点亮 3 个格子，表示 3/8。",
      hint: "从左到右点击格子，更容易看清“部分 / 整体”。",
      label: "3/8",
    }),
    quiz: {
      question: "把 8 等份中的 3 份写成分数是多少？",
      options: ["3/8", "8/3", "5/8", "3/5"],
      answerIndex: 0,
      explanation: "分母表示平均分成 8 份，分子表示取了 3 份。",
      retryHint: "先看清楚分母和分子，再选一次。",
    },
    summary: "你已经能用分数表示整体中的一部分。",
    masteryHint: "记住：先平均分，再写分数。",
    nextPreview: "下一课我们会看长方形面积。",
  },
  {
    id: "decimal-meaning",
    grade: 4,
    subject: "math",
    title: "小数的意义",
    focus: "理解十分之一、百分之一和 0.4 这样的写法。",
    teacherGoal: "学会把小数看成“分数的另一种写法”。",
    narration: [
      "把一块长度条平均分成 10 份，每一份就是 0.1。",
      "如果取了 4 份，就可以写成 0.4。",
      "小数和分数一样，都是在表示整体中的一部分。",
    ],
    slides: [
      {
        title: "十分之一",
        body: "把 1 个整体平均分成 10 份，每一份就是 0.1。",
        note: "0.1 就是十分之一。",
      },
      {
        title: "0.4 的意思",
        body: "0.4 表示 4 个 0.1，也就是 4 个十分之一。",
        note: "先看十分位，再看数字 4。",
      },
      {
        title: "和分数联系起来",
        body: "0.4 也可以理解成 4/10。",
        note: "小数和分数可以互相理解。",
      },
    ],
    interaction: interaction({
      kind: "number-line",
      templateKey: "number-line",
      templateOptions: ["number-line", "fraction-bar", "general-board"],
      rows: 1,
      columns: 10,
      targetCount: 4,
      prompt: "点亮 4 个刻度，表示 0.4。",
      hint: "每一个刻度代表 0.1。",
      label: "0.4",
      cellLabels: ["0", "0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9"],
    }),
    quiz: {
      question: "0.4 表示几个十分之一？",
      options: ["4 个", "10 个", "40 个", "0 个"],
      answerIndex: 0,
      explanation: "0.4 表示 4 个 0.1，也就是 4 个十分之一。",
      retryHint: "想一想每个小格代表多少。",
    },
    summary: "你已经知道小数可以表示十分之一这样的部分。",
    masteryHint: "记住：0.4 就是 4 个十分之一。",
    nextPreview: "下一课我们会继续回到图形面积。",
  },
  {
    id: "rectangle-area",
    grade: 5,
    subject: "math",
    title: "长方形面积",
    focus: "理解面积 = 长 × 宽，并认识平方单位。",
    teacherGoal: "学会用单位方格看懂长方形面积。",
    narration: [
      "长方形的面积可以理解成“里面有多少个单位小方格”。",
      "如果长方形长 5 厘米、宽 3 厘米，面积就是 5 × 3。",
      "算出来的结果要写成平方单位，比如平方厘米。",
    ],
    slides: [
      {
        title: "面积的直观理解",
        body: "把长方形铺满单位方格，数一数一共有多少个。",
        note: "面积就是方格的总数。",
      },
      {
        title: "面积公式",
        body: "长方形面积 = 长 × 宽。",
        note: "记住是乘法，不是加法。",
      },
      {
        title: "单位要写对",
        body: "面积的单位是平方厘米、平方分米、平方米。",
        note: "面积单位和长度单位不一样。",
      },
    ],
    interaction: interaction({
      kind: "area-grid",
      templateKey: "area-split",
      templateOptions: ["area-split", "general-board"],
      rows: 3,
      columns: 4,
      targetCount: 12,
      prompt: "点亮 3 行 4 列的单位方格，看看面积有多大。",
      hint: "面积就是单位方格的总数。",
      label: "3 × 4 = 12",
    }),
    quiz: {
      question: "长 5 厘米、宽 3 厘米的长方形面积是多少？",
      options: ["8 平方厘米", "15 平方厘米", "35 平方厘米", "10 平方厘米"],
      answerIndex: 1,
      explanation: "面积 = 长 × 宽 = 5 × 3 = 15 平方厘米。",
      retryHint: "面积要乘，不是加。",
    },
    summary: "你已经知道长方形面积怎么求。",
    masteryHint: "面积单位要记得写成平方单位。",
    nextPreview: "学完面积后，你就能更准确地解决图形题。",
  },
  {
    id: "two-step-word-problem",
    grade: 6,
    subject: "math",
    title: "两步应用题",
    focus: "读懂条件、找数量关系、列两步算式。",
    teacherGoal: "学会先读题，再找已知和所求。",
    narration: [
      "应用题最重要的是先读懂题目，再找出有用的信息。",
      "如果题目里有两层关系，就要分两步计算。",
      "做完后要检查答案是否和题意一致。",
    ],
    slides: [
      {
        title: "先读题",
        body: "把题目中的条件一句一句圈出来。",
        note: "读题是解题的第一步。",
      },
      {
        title: "找关系",
        body: "看看条件之间是什么关系，是先求什么，再求什么。",
        note: "数量关系比答案更重要。",
      },
      {
        title: "列式并检查",
        body: "把两步算式写出来，再检查结果合不合理。",
        note: "答案要能回到题目中去。",
      },
    ],
    interaction: interaction({
      kind: "problem-map",
      templateKey: "problem-map",
      templateOptions: ["problem-map", "general-board"],
      rows: 2,
      columns: 2,
      targetCount: 4,
      prompt: "按顺序点亮四个步骤：读题、找条件、列算式、检查答案。",
      hint: "应用题的关键是一步一步拆开。",
      label: "两步解题",
      cellLabels: ["读题", "找条件", "列算式", "检查"],
    }),
    quiz: {
      question: "一盒彩笔 8 元，买 3 盒要多少钱？",
      options: ["24 元", "11 元", "18 元", "21 元"],
      answerIndex: 0,
      explanation: "8 × 3 = 24，先求每盒彩笔价格，再求总价。",
      retryHint: "先想每盒多少钱，再乘盒数。",
    },
    summary: "你已经会用两步来解决简单应用题。",
    masteryHint: "读题、找条件、列式、检查，这四步很重要。",
    nextPreview: "后面还可以继续扩展到分数应用题和速度问题。",
  },
];

export function getLessonByIndex(index) {
  const safeIndex = Math.min(Math.max(index, 0), lessons.length - 1);
  return lessons[safeIndex] || lessons[0];
}

export function getLessonCount() {
  return lessons.length;
}
