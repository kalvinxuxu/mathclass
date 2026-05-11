export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    slideIndex: 0,
    selectedCells: [],
    selectedQuizIndex: null,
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

  return {
    ...lesson,
    narration: [...lesson.narration],
    slides: lesson.slides.map((slide, index) => ({
      ...slide,
      order: index + 1,
    })),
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
        phase: "introducing",
      };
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
      if (!event.boardSolved) {
        return state;
      }
      return {
        ...state,
        phase: "quizzing",
      };
    case "submit-quiz":
      return event.correct
        ? {
            ...state,
            phase: "summarizing",
            quizAttempt: state.quizAttempt + 1,
            lastQuizResult: event.result,
            lessonResults: [
              ...state.lessonResults,
              {
                lessonIndex: state.lessonIndex,
                correct: true,
                quizAttempt: state.quizAttempt + 1,
              },
            ],
            completedLessons: state.completedLessons.includes(state.lessonIndex)
              ? state.completedLessons
              : [...state.completedLessons, state.lessonIndex],
          }
        : {
            ...state,
            phase: "correcting",
            quizAttempt: state.quizAttempt + 1,
            lastQuizResult: event.result,
          };
    case "retry-quiz":
      return {
        ...state,
        phase: "quizzing",
        selectedQuizIndex: null,
      };
    case "next-lesson":
      return event.hasNextLesson
        ? {
            ...state,
            phase: "introducing",
            lessonIndex: state.lessonIndex + 1,
            slideIndex: 0,
            selectedCells: [],
            selectedQuizIndex: null,
            quizAttempt: 0,
            lastQuizResult: null,
            boardTemplateOverride: "",
            boardTemplateSource: "auto",
            voiceStatus: "idle",
            voiceBackend: state.voiceBackend || "server",
            voiceLineIndex: -1,
            voiceError: "",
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
    default:
      return state;
  }
}
