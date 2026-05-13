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
    currentOrder: [],       // for sorting template
    draggedItem: null,       // for drag-drop template
    placements: {},         // {itemId: zoneIndex} for drag-drop template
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

  return {
    ...lesson,
    narration: [...lesson.narration],
    slides: lesson.slides.map((slide, index) => ({
      ...slide,
      order: index + 1,
    })),
    quizChain,
    quiz: firstQuiz
      ? {
          ...firstQuiz,
          question: firstQuiz.prompt,
        }
      : lesson.quiz,
    narrationTimeline,
  };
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
