import { getRecommendedInteractionType } from "./exercise.js";

// Visual types for diagram rendering
export const VISUAL_TYPES = Object.freeze({
  VENN: "venn",
  COORDINATE: "coordinate",
  DIRECTION: "direction",
  PROCESS: "process",
  AREA: "area"
});

function createTeacherSessionState() {
  return {
    sessionId: "",
    status: "idle",
    mode: "idle",
    isInterrupted: false,
    pendingQuestion: "",
    messages: [],
    suggestedPrompts: [],
    resumeTargetSlide: 0,
    teacherMood: "idle",
    error: "",
  };
}

function createTeacherPrepState() {
  return {
    status: "idle",
    percent: 0,
    phaseLabel: "",
    currentSlide: 0,
    targetSlideCount: 0,
    jobId: "",
    error: "",
  };
}

export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    slideIndex: 0,
    selectedCells: [],
    selectedQuizIndex: null,
    quizStepIndex: 0,
    quizAttempt: 0,
    lastQuizResult: null,
    lessonResults: [],
    completedLessons: [],
    boardTemplateOverride: "",
    boardTemplateSource: "auto",
    voiceStatus: "idle",
    voiceBackend: "server",
    voiceLineIndex: -1,
    voiceError: "",
    correctionStepIndex: 0,
    guideQuestions: [],
    warningJump: false,
    isJumpLearn: false,
    learnMode: "full",
    selectedUnitId: null,
    // New interaction types state
    connectionSource: null,  // for connection template
    connections: [],         // [[from, to], ...] for connection template
    currentOrder: [],         // for sorting and fill-blank templates
    blankAnswers: [],         // for fill-blank template (independent state)
    draggedItem: null,         // for drag-drop template
    placements: {},           // {itemId: zoneIndex} for drag-drop template
    teacherSession: createTeacherSessionState(),
    teacherPrep: createTeacherPrepState(),
  };
}

export function setBoardTemplateOverride(state, templateKey) {
  return {
    ...state,
    boardTemplateOverride: templateKey || "",
    boardTemplateSource: templateKey ? "manual" : "auto",
  };
}

export function buildLessonPackage(lesson) {
  const narrationTimeline = lesson.slides.map((slide, index) => ({
    index,
    title: slide.title,
    text: lesson.narration[index] || slide.body,
  }));
  const quizChain = Array.isArray(lesson.quizChain) ? lesson.quizChain : [];
  const firstQuiz = quizChain[0];

  // Apply recommended interaction type from knowledge point mapping
  const knowledgePointId = lesson.knowledgePointId;
  const recommendedType = getRecommendedInteractionType(knowledgePointId);
  const interaction = {
    ...lesson.interaction,
  };
  // Only override if lesson has a knowledgePointId mapping to a known type
  if (recommendedType && recommendedType !== "grid-select") {
    interaction.templateKey = recommendedType;
    // Update templateOptions to include the recommended type as first option
    if (interaction.templateOptions) {
      const options = [recommendedType, ...interaction.templateOptions.filter(o => o !== recommendedType)];
      interaction.templateOptions = options;
    } else {
      interaction.templateOptions = [recommendedType];
    }
    // Migrate interaction payload to match new template structure
    applyInteractionPayloadMigration(interaction, recommendedType, knowledgePointId);
  }

  // Normalize quiz chain to include type and interaction metadata
  const normalizedQuizChain = quizChain.map((question) => ({
    ...question,
    type: question.type || "choice",
    interaction: question.interaction || null,
    correctAnswer:
      question.correctAnswer ??
      question.interaction?.correctAnswer ??
      question.answerIndex,
  }));

  return {
    ...lesson,
    narration: [...lesson.narration],
    slides: lesson.slides.map((slide, index) => ({
      ...slide,
      order: index + 1,
    })),
    quizChain: normalizedQuizChain,
    quiz: firstQuiz
      ? {
          ...firstQuiz,
          question: firstQuiz.prompt,
        }
      : lesson.quiz,
    narrationTimeline,
    interaction,
  };
}

/**
 * Migrate interaction payload from old structure to new template structure
 * Transforms rows/columns/cellLabels into items/correctAnswer for new templates
 */
function applyInteractionPayloadMigration(interaction, templateKey, knowledgePointId) {
  // Only migrate if we have old-style grid data
  if (!interaction.rows || !interaction.columns) {
    return;
  }

  const { rows, columns, cellLabels = [], conceptAction = "", prompt = "" } = interaction;

  switch (templateKey) {
    case "fill-blank": {
      // For fill-blank: create items from cellLabels or generate from concept
      const items = cellLabels.length > 0
        ? cellLabels
        : generateFillBlankItems(knowledgePointId, conceptAction, prompt);
      interaction.items = items;
      // correctAnswer is array of correct values (empty initially, user fills in)
      interaction.correctAnswer = items.map(() => "");
      // Remove old grid structure
      delete interaction.rows;
      delete interaction.columns;
      delete interaction.targetCount;
      delete interaction.cellLabels;
      break;
    }

    case "connection": {
      // For connection: split items into pairs (left/right columns)
      const totalItems = rows * columns;
      const itemCount = Math.min(totalItems, cellLabels.length || 6);
      const items = cellLabels.length > 0
        ? cellLabels.slice(0, itemCount)
        : generateConnectionItems(knowledgePointId, conceptAction);
      interaction.items = items;
      // correctAnswer: pairs are [0, 3], [1, 4], [2, 5] for 6 items
      const pairCount = Math.floor(items.length / 2);
      interaction.correctAnswer = Array.from({ length: pairCount }, (_, i) => [i, i + pairCount]);
      delete interaction.rows;
      delete interaction.columns;
      delete interaction.targetCount;
      delete interaction.cellLabels;
      break;
    }

    case "sorting": {
      // For sorting: items are the items to be sorted
      const items = cellLabels.length > 0
        ? cellLabels
        : generateSortItems(knowledgePointId, conceptAction);
      interaction.items = items;
      // correctAnswer: original order indices [0, 1, 2, 3...]
      interaction.correctAnswer = items.map((_, i) => i);
      delete interaction.rows;
      delete interaction.columns;
      delete interaction.targetCount;
      delete interaction.cellLabels;
      break;
    }

    case "drag-drop": {
      // For drag-drop: items and dropZones
      const items = cellLabels.length > 0
        ? cellLabels
        : generateDragDropItems(knowledgePointId, conceptAction);
      interaction.items = items;
      interaction.dropZones = items.map((_, i) => `zone-${i}`);
      // correctAnswer: where each item should go
      interaction.correctAnswer = items.map((_, i) => i);
      delete interaction.rows;
      delete interaction.columns;
      delete interaction.targetCount;
      delete interaction.cellLabels;
      break;
    }

    default:
      // For other templates (number-line, fraction-bar, etc.), keep original structure
      break;
  }
}

/**
 * Generate fill-blank items based on knowledge point
 */
function generateFillBlankItems(knowledgePointId, conceptAction, prompt) {
  const templates = {
    "decimal-times-integer": [
      "小数乘整数，先把小数当成什么来计算？",
      "积的小数位数等于什么？",
      "3.5 × 4 的积是多少？"
    ],
    "decimal-times-decimal": [
      "1.2 × 0.3，两个因数共有几位小数？",
      "所以积应该有几位小数？",
      "先按整数计算，再缩小多少倍？"
    ],
    "fraction-division": [
      "分数除以整数，等于乘以它的什么？",
      "2/3 ÷ 4 = ?"
    ],
    "fraction-reduction": [
      "什么是分数的基本性质？",
      "约分的目的是什么？"
    ],
    "common-denominator": [
      "通分的目的是什么？",
      "找最小公倍数的方法有哪些？"
    ],
    "fraction-decimal-conversion": [
      "分数化小数，用分子除以什么？",
      "0.25 = ?/?"
    ],
    "probability-expression": [
      "盒子中有3个红球，2个蓝球，摸到红球的概率是？",
      "概率用什么形式表示？"
    ],
  };

  return templates[knowledgePointId] || [
    prompt || conceptAction || "请填写正确答案"
  ];
}

/**
 * Generate connection items based on knowledge point
 */
function generateConnectionItems(knowledgePointId, conceptAction) {
  const templates = {
    "decimal-multiplication-law": [
      "交换律", "a×b = b×a",
      "结合律", "(a×b)×c = a×(b×c)",
      "分配律", "(a+b)×c = a×c + b×c"
    ],
    "fraction-basic-property": [
      "分子分母同时乘", "分数大小不变",
      "分子分母同时除以", "分数大小不变",
      "约分", "化为最简分数"
    ],
    "equation-concept": [
      "含有未知数的等式", "叫做方程",
      "等式两边同时加", "等式仍然成立",
      "等式两边同时减", "等式仍然成立"
    ],
  };

  return templates[knowledgePointId] || [
    conceptAction || "概念A",
    "定义A",
    conceptAction || "概念B",
    "定义B"
  ];
}

/**
 * Generate sorting items based on knowledge point
 */
function generateSortItems(knowledgePointId, conceptAction) {
  const templates = {
    "decimal-multiplication-application": [
      "读题",
      "列式",
      "计算",
      "验算"
    ],
    "solve-simple-equation": [
      "写等式",
      "移项",
      "合并",
      "求解"
    ],
    "position-application": [
      "确定参照点",
      "测量距离",
      "确定方向",
      "表示位置"
    ],
  };

  return templates[knowledgePointId] || [
    conceptAction || "步骤1",
    "步骤2",
    "步骤3"
  ];
}

/**
 * Generate drag-drop items based on knowledge point
 */
function generateDragDropItems(knowledgePointId, conceptAction) {
  const templates = {
    "position-description": [
      "(0, 0)",
      "(1, 0)",
      "(0, 1)",
      "(1, 1)"
    ],
    "direction-and-distance": [
      "北偏东30°",
      "南偏西45°",
      "东偏北60°",
      "西偏南15°"
    ],
    "parallelogram-area": [
      "底",
      "高",
      "底 × 高",
      "平行四边形面积公式"
    ],
    "triangle-area": [
      "底",
      "高",
      "底 × 高 ÷ 2",
      "三角形面积公式"
    ],
    "trapezoid-area": [
      "上底",
      "下底",
      "高",
      "(上底+下底)×高÷2"
    ],
  };

  return templates[knowledgePointId] || [
    conceptAction || "选项A",
    "选项B",
    "选项C"
  ];
}

export function getVoiceStatusLabel(status, backend = "server") {
  const labels = {
    idle: "语音待命",
    buffering: "语音准备中",
    speaking: "语音讲解中",
    paused: "语音已暂停",
    finished: "语音已完成",
    unavailable: "浏览器不支持语音",
    error: "语音播放失败",
  };
  if (status === "speaking") {
    return backend === "browser" ? "浏览器语音讲解中" : "服务端语音讲解中";
  }

  return labels[status] || "语音待命";
}

export function getPhaseLabel(phase) {
  const labels = {
    idle: "准备进入",
    introducing: "课前导入",
    explaining: "AI 讲解",
    interacting: "交互看板",
    quizzing: "随堂测验",
    correcting: "错题纠正",
    summarizing: "课堂总结",
    completed: "课程完成",
  };
  return labels[phase] || "进行中";
}

export function getLessonProgressText(currentIndex, totalCount) {
  const lessonNumber = Math.min(currentIndex + 1, totalCount);
  return `第 ${lessonNumber} / ${totalCount} 课`;
}

export function toggleCellSelection(selectedCells, cellIndex) {
  if (selectedCells.includes(cellIndex)) {
    return selectedCells.filter((item) => item !== cellIndex);
  }
  return [...selectedCells, cellIndex].sort((a, b) => a - b);
}

export function isBoardSolved(selectedCells, targetCount) {
  return selectedCells.length === targetCount;
}

/**
 * Unified interaction completion checker
 * Checks if the current state satisfies the interaction's completion criteria
 * @param {Object} state - Classroom state
 * @param {Object} interaction - Interaction config with templateKey, correctAnswer, etc.
 * @returns {boolean} Whether the interaction is solved
 */
export function isInteractionSolved(state, interaction) {
  if (!interaction) return false;

  const { templateKey, correctAnswer } = interaction;

  switch (templateKey) {
    case "fill-blank":
      return isSortSolved(state.blankAnswers, correctAnswer);

    case "connection":
      return isConnectionSolved(state.connections, correctAnswer);

    case "sorting":
      return isSortSolved(state.currentOrder, correctAnswer);

    case "drag-drop":
      return isDragDropSolved(state.placements, correctAnswer);

    case "number-line":
    case "fraction-bar":
    case "area-split":
    case "problem-map":
    case "general-board":
    default:
      return isBoardSolved(state.selectedCells, interaction.targetCount);
  }
}

// Helper functions for new interaction types

export function isConnectionSolved(connections, correctPairs) {
  if (!Array.isArray(connections) || !Array.isArray(correctPairs)) {
    return false;
  }
  if (connections.length !== correctPairs.length) {
    return false;
  }
  // Check if all connections match (order doesn't matter)
  const sortedConn = connections.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort();
  const sortedCorrect = correctPairs.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort();
  return JSON.stringify(sortedConn) === JSON.stringify(sortedCorrect);
}

export function isSortSolved(currentOrder, correctOrder) {
  if (!Array.isArray(currentOrder) || !Array.isArray(correctOrder)) {
    return false;
  }
  if (currentOrder.length !== correctOrder.length) {
    return false;
  }
  return currentOrder.every((val, idx) => val === correctOrder[idx]);
}

export function isDragDropSolved(placements, correctMapping) {
  if (!placements || typeof placements !== "object" || !correctMapping) {
    return false;
  }
  // correctMapping is an array where index = itemId, value = correct zoneIndex
  for (const [itemIdStr, zoneIdx] of Object.entries(placements)) {
    const itemId = parseInt(itemIdStr, 10);
    if (zoneIdx !== correctMapping[itemId]) {
      return false;
    }
  }
  return true;
}

export function toggleConnection(connections, sourceIndex, targetIndex) {
  if (sourceIndex === targetIndex) return connections;
  const pair = [Math.min(sourceIndex, targetIndex), Math.max(sourceIndex, targetIndex)];
  const exists = connections.some(
    ([a, b]) => a === pair[0] && b === pair[1]
  );
  if (exists) {
    return connections.filter(([a, b]) => !(a === pair[0] && b === pair[1]));
  }
  return [...connections, pair];
}

export function moveSortItem(currentOrder, fromIndex, toIndex) {
  const newOrder = [...currentOrder];
  const [item] = newOrder.splice(fromIndex, 1);
  newOrder.splice(toIndex, 0, item);
  return newOrder;
}

export function summarizeLessonOutcome({ quizAttempt, correct }) {
  if (!correct) {
    return "需要继续巩固";
  }
  if (quizAttempt <= 1) {
    return "已掌握";
  }
  return "已完成，建议复习一次";
}

export function advanceFlow(state, event) {
  switch (event.type) {
    case "start":
      return {
        ...createClassroomState(),
        phase: state.learnMode === "skip" ? "quizzing" : "introducing",
        lessonIndex: state.lessonIndex,
        learnMode: state.learnMode,
      };
    case "start-from-lesson": {
      const targetIndex = event.lessonIndex ?? 0;
      const learnMode = event.learnMode ?? "full";
      // Check for incomplete prerequisite points if warningJump is being set
      let warningJump = false;
      if (event.warningJump === undefined) {
        // Default: no warning unless prerequisites are checked
        warningJump = false;
      } else {
        warningJump = event.warningJump;
      }
      return {
        ...createClassroomState(),
        lessonIndex: targetIndex,
        phase: learnMode === "skip" ? "quizzing" : "introducing",
        learnMode,
        warningJump,
      };
    }
    case "open-explanation":
      return {
        ...state,
        phase: "explaining",
        slideIndex: 0,
        voiceStatus: "idle",
        voiceBackend: state.voiceBackend || "server",
        voiceLineIndex: -1,
        voiceError: "",
      };
    case "next-slide":
      if (event.isLastSlide) {
        return {
          ...state,
          phase: "interacting",
          voiceStatus: "finished",
        };
      }
      return {
        ...state,
        slideIndex: Math.min(state.slideIndex + 1, event.slideCount - 1),
      };
    case "enter-quiz":
      // 允许跳过完成要求直接进入测验
      return {
        ...state,
        phase: "quizzing",
        quizStepIndex: 0,
        selectedQuizIndex: null,
        lastQuizResult: null,
      };
    case "submit-quiz": {
      const nextAttempt = state.quizAttempt + 1;
      if (event.correct && event.hasMoreQuizQuestions) {
        return {
          ...state,
          quizAttempt: nextAttempt,
          lastQuizResult: event.result,
        };
      }

      return event.correct
        ? {
            ...state,
            phase: "summarizing",
            quizAttempt: nextAttempt,
            lastQuizResult: event.result,
            lessonResults: [
              ...state.lessonResults,
              {
                lessonIndex: state.lessonIndex,
                correct: true,
                quizAttempt: nextAttempt,
              },
            ],
            completedLessons: state.completedLessons.includes(state.lessonIndex)
              ? state.completedLessons
              : [...state.completedLessons, state.lessonIndex],
          }
        : {
            ...state,
            phase: "correcting",
            quizAttempt: nextAttempt,
            lastQuizResult: event.result,
          };
    }
    case "set-guide-questions":
      return {
        ...state,
        guideQuestions: event.guideQuestions,
        correctionStepIndex: 0,
      };
    case "submit-guide": {
      const result = event.result;
      if (result.correct) {
        if (state.correctionStepIndex >= state.guideQuestions.length - 1) {
          return {
            ...state,
            phase: "quizzing",
            selectedQuizIndex: null,
            correctionStepIndex: 0,
            guideQuestions: [],
            lastQuizResult: null,
          };
        }
        return {
          ...state,
          correctionStepIndex: state.correctionStepIndex + 1,
          selectedQuizIndex: null,
          lastQuizResult: result,
        };
      }
      return {
        ...state,
        selectedQuizIndex: null,
        lastQuizResult: result,
      };
    }
    case "retry-quiz":
      return {
        ...state,
        phase: "quizzing",
        selectedQuizIndex: null,
      };
    case "next-quiz-question":
      if (state.quizStepIndex >= event.quizLength - 1) {
        return {
          ...state,
          phase: "summarizing",
          selectedQuizIndex: null,
          lastQuizResult: null,
        };
      }
      return {
        ...state,
        quizStepIndex: state.quizStepIndex + 1,
        selectedQuizIndex: null,
        lastQuizResult: null,
      };
    case "next-lesson":
      return event.hasNextLesson
        ? {
            ...createClassroomState(),
            lessonIndex: state.lessonIndex + 1,
            phase: state.learnMode === "skip" ? "quizzing" : "introducing",
            learnMode: state.learnMode,
            slideIndex: 0,
            selectedCells: [],
            selectedQuizIndex: null,
            quizStepIndex: 0,
            quizAttempt: 0,
            lastQuizResult: null,
            boardTemplateOverride: "",
            boardTemplateSource: "auto",
            voiceStatus: "idle",
            voiceBackend: state.voiceBackend || "server",
            voiceLineIndex: -1,
            voiceError: "",
            correctionStepIndex: 0,
            guideQuestions: [],
            warningJump: false,
            teacherSession: createTeacherSessionState(),
          }
        : {
            ...state,
            phase: "completed",
            boardTemplateOverride: "",
            boardTemplateSource: "auto",
            voiceStatus: "finished",
          };
    case "restart":
      return createClassroomState();
    case "skip-to-quiz":
      return {
        ...createClassroomState(),
        lessonIndex: event.lessonIndex,
        phase: "quizzing",
        learnMode: "skip",
        quizStepIndex: 0,
        selectedQuizIndex: null,
        lastQuizResult: null,
        quizAttempt: 0,
        // 标记为跳跃学习
        isJumpLearn: true,
      };
    default:
      return state;
  }
}

export function buildTeacherSessionStartPayload(lesson, pkg, currentState) {
  const slide = pkg.slides[currentState.slideIndex] || pkg.slides[0];
  return {
    lessonId: lesson.id,
    knowledgePointId: lesson.knowledgePointId,
    lessonTitle: lesson.title,
    lessonFocus: lesson.focus,
    currentSlide: {
      title: slide.title,
      body: slide.body,
      note: slide.note,
    },
    slides: pkg.slides.map((item) => ({ title: item.title, body: item.body, note: item.note })),
    currentQuestion: pkg.quiz ? { prompt: pkg.quiz.prompt, skillTarget: pkg.quiz.skillTarget } : null,
    studentProgress: {
      completedLessons: currentState.completedLessons,
      lessonIndex: currentState.lessonIndex,
    },
    learnMode: currentState.learnMode,
  };
}

export function initTeacherSessionForTest({ lesson, pkg, slideIndex }) {
  const fakeState = {
    slideIndex,
    completedLessons: [],
    lessonIndex: 0,
    learnMode: "full",
  };
  // Actually call buildTeacherSessionStartPayload to build the payload
  buildTeacherSessionStartPayload(lesson, pkg, fakeState);
  return {
    status: "loading",
    mode: "narrating",
    isInterrupted: false,
    teacherMood: "speaking",
    error: "",
  };
}
