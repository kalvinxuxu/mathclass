export const DIFFICULTY_LEVELS = Object.freeze([
  Object.freeze({ stars: 1, label: "概念识别" }),
  Object.freeze({ stars: 2, label: "直接套用" }),
  Object.freeze({ stars: 3, label: "轻度变式" }),
  Object.freeze({ stars: 4, label: "多步判断" }),
  Object.freeze({ stars: 5, label: "综合易错" }),
]);

const QUESTION_TYPES = new Set(["choice", "fill-blank", "connection"]);

const REQUIRED_QUESTION_FIELDS = [
  "id",
  "difficulty",
  "difficultyLabel",
  "skillTarget",
  "misconception",
  "prompt",
  "options",
  "answerIndex",
  "explanation",
  "retryHint",
];

function hasOwn(object, key) {
  return Object.hasOwn(object, key);
}

function getQuestionType(question) {
  return question.type || "choice";
}

export function validateQuestionBank(questionBank) {
  if (!questionBank || typeof questionBank !== "object") {
    return ["questionBank must be an object"];
  }

  const errors = [];
  const expectedKeys = DIFFICULTY_LEVELS.map((level) => String(level.stars));
  const actualKeys = Object.keys(questionBank).sort((a, b) => Number(a) - Number(b));

  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index])
  ) {
    errors.push("questionBank must contain exactly difficulty levels 1, 2, 3, 4, 5");
  }

  for (const level of DIFFICULTY_LEVELS) {
    const questions = questionBank[level.stars];

    if (!Array.isArray(questions)) {
      errors.push(`difficulty ${level.stars} must be an array`);
      continue;
    }

    if (questions.length < 2) {
      errors.push(`difficulty ${level.stars} must contain at least 2 questions`);
    }

    questions.forEach((question, index) => {
      const questionLabel = `difficulty ${level.stars} question ${index + 1}`;

      if (!question || typeof question !== "object") {
        errors.push(`${questionLabel} must be an object`);
        return;
      }

      for (const field of REQUIRED_QUESTION_FIELDS) {
        if (!hasOwn(question, field) || question[field] === undefined) {
          errors.push(`${questionLabel} missing ${field}`);
        }
      }

      if (question.difficulty !== level.stars) {
        errors.push(`${questionLabel} has mismatched difficulty`);
      }

      const questionType = getQuestionType(question);

      if (!QUESTION_TYPES.has(questionType)) {
        errors.push(`${questionLabel} has unsupported type`);
      }

      if (questionType === "choice") {
        if (!Array.isArray(question.options) || question.options.length < 2) {
          errors.push(`${questionLabel} must have at least 2 options`);
        }

        if (
          Number.isInteger(question.answerIndex) === false ||
          question.answerIndex < 0 ||
          question.answerIndex >= (question.options?.length || 0)
        ) {
          errors.push(`${questionLabel} has invalid answerIndex`);
        }
      }

      if (questionType === "fill-blank" && !Array.isArray(question.correctAnswer)) {
        errors.push(`${questionLabel} fill-blank questions require correctAnswer array`);
      }

      if (questionType === "connection" && !Array.isArray(question.interaction?.correctAnswer)) {
        errors.push(`${questionLabel} connection questions require interaction.correctAnswer`);
      }
    });
  }

  return errors;
}

function isTooSimilar(prev, next) {
  if (!prev || !next) return false;
  if (prev.valueSignature == null || next.valueSignature == null) return false;
  if (prev.valueSignature !== next.valueSignature) return false;
  return prev.structureSignature === next.structureSignature ||
    (prev.skillType === "direct_compute" && next.skillType === "inverse_reasoning") ||
    (prev.skillType === "inverse_reasoning" && next.skillType === "direct_compute");
}

function pickQuestions(questions, limit) {
  const selected = [];
  for (const candidate of questions) {
    const prev = selected[selected.length - 1];
    if (isTooSimilar(prev, candidate)) continue;
    selected.push(candidate);
    if (selected.length === limit) break;
  }
  return selected;
}

export function selectQuizChain(questionBank, options = {}) {
  const {
    maxDifficulty = 4,
    questionsPerLevel = 3,
  } = options;

  const picked = [];
  let step = 1;

  for (let difficulty = 1; difficulty <= maxDifficulty; difficulty += 1) {
    const questions = questionBank[difficulty] || [];
    const slice = pickQuestions(questions, questionsPerLevel);
    for (const question of slice) {
      picked.push({
        ...question,
        step,
      });
      step += 1;
    }
  }

  return picked;
}

export function selectDefaultQuizChain(questionBank) {
  return selectQuizChain(questionBank, {
    maxDifficulty: 4,
    questionsPerLevel: 3,
  });
}

export function selectGuideQuestions(questionBank, count = 3, excludeIds = []) {
  const guidePool = [];
  const targetDifficulties = [5, 4];

  for (const difficulty of targetDifficulties) {
    const questions = questionBank[difficulty] || [];
    for (const q of questions) {
      if (!excludeIds.includes(q.id)) {
        guidePool.push({ ...q, sourceDifficulty: difficulty });
      }
    }
  }

  const selected = guidePool.slice(0, count);
  return selected;
}

export function evaluateQuizSelection(question, selectedIndex) {
  const validSelection =
    Number.isInteger(selectedIndex) &&
    selectedIndex >= 0 &&
    selectedIndex < question.options.length;

  if (!validSelection) {
    return {
      correct: false,
      selectedIndex: null,
      expectedIndex: question.answerIndex,
      selectedText: "",
      expectedText: question.options[question.answerIndex],
      feedback: "先选择一个答案，再提交。",
    };
  }

  const correct = selectedIndex === question.answerIndex;
  return {
    correct,
    selectedIndex,
    expectedIndex: question.answerIndex,
    selectedText: question.options[selectedIndex],
    expectedText: question.options[question.answerIndex],
    feedback: correct ? question.explanation : question.retryHint,
  };
}

export function evaluateFillBlank(question, blankAnswers) {
  const correctAnswer = question.correctAnswer || question.interaction?.correctAnswer || [];
  const trimmedAnswers = (blankAnswers || []).map((a) => String(a).trim());
  const trimmedCorrect = correctAnswer.map((a) => String(a).trim());
  const correct = trimmedAnswers.length === trimmedCorrect.length &&
    trimmedAnswers.every((a, i) => a === trimmedCorrect[i]);

  return {
    correct,
    submittedAnswers: blankAnswers,
    expectedAnswers: correctAnswer,
    feedback: correct ? question.explanation || "回答正确！" : question.retryHint || "答案不正确，请再试一次。",
  };
}

export function evaluateConnection(question, connections) {
  const correctAnswer = question.interaction?.correctAnswer || [];
  const sortedConn = (connections || []).map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort();
  const sortedCorrect = correctAnswer.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort();
  const correct = JSON.stringify(sortedConn) === JSON.stringify(sortedCorrect);

  return {
    correct,
    submittedConnections: connections,
    expectedConnections: correctAnswer,
    feedback: correct ? question.explanation || "连接正确！" : question.retryHint || "连接不正确，请再试一次。",
  };
}
