import { lessons, getLessonByIndex, getLessonCount, getLessonIndexByPointId, curriculum } from "./data/mathCourse.js";
import { CURRICULUM_KEYS, isCurriculumAvailable, getCurriculumFull, buildLessonsForCurriculum, getGradeFromKey, getVolumeFromKey } from "./data/curricula.js";
import {
  advanceFlow,
  buildLessonPackage,
  getLessonProgressText,
  getPhaseLabel,
  getVoiceStatusLabel,
  setBoardTemplateOverride,
  summarizeLessonOutcome,
  toggleCellSelection,
  toggleConnection,
  moveSortItem,
  createClassroomState,
  isInteractionSolved,
  buildTeacherSessionStartPayload,
} from "./utils/classroom.js";
import {
  getInteractionTemplateLabel,
  resolveInteractionTemplate,
} from "./utils/interactionBoard.js";
import { evaluateQuizSelection, evaluateFillBlank, evaluateConnection, selectGuideQuestions } from "./utils/quiz.js";
import { getRecommendedInteractionType } from "./utils/exercise.js";
import { createNarrationPlayer } from "./utils/speech.js";
import { renderVisualBlock, getActiveVisual } from "./utils/lessonVisual.js";
import { getProgress, saveProgress } from "./utils/progress.js";
import {
  getKnowledgeGraph,
  getUnitProgress,
  updateKnowledgePointStatus,
} from "./utils/knowledgeGraph.js";
import {
  getLandingPageContent,
  getLandingPrimaryCtaHref,
  getLandingSecondaryCtaHref,
  getLandingViewFromSearch,
  getPageMetadata,
  renderLandingSections,
} from "./utils/landingPage.js";
import { askTeacher, startTeacherSession, updateTeacherSlide, startTeacherLessonPrep, getTeacherLessonPrepStatus } from "./utils/teacherAgentClient.js";

// Browser-only globals — guard so we can import main.js in Node tests
const root = typeof document !== "undefined" ? document.getElementById("root") : null;
const isTeacherMode = typeof window !== "undefined" && new URL(window.location.href).searchParams.get("mode") === "teacher";

if (typeof window !== "undefined" && !root) {
  throw new Error("Root element not found");
}

let state = createClassroomState();
let narrationWarmState = "idle";
let narrationWarmPromise = null;

function getPreparedSlideNarration(state, slideIndex) {
  const prepared = state.teacherLessonPackage?.slides?.find((slide) => slide.slideIndex === slideIndex);
  return prepared?.narrationText || "";
}

function getPreparedSlideAudio(state, slideIndex) {
  const prepared = state.teacherLessonPackage?.slides?.find((slide) => slide.slideIndex === slideIndex);
  return prepared?.audioUrl || "";
}

function getState() {
  return state;
}

// Phase 1:课堂级共享音频引用
let activePreparedAudio = null;
let lessonPlaybackToken = 0;

// Phase 2:helper函数
function stopLessonAudioPlayback() {
  if (activePreparedAudio) {
    activePreparedAudio.pause();
    activePreparedAudio.src = "";
    activePreparedAudio = null;
  }
  // 停止浏览器语音 fallback
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function claimLessonPlaybackToken() {
  return ++lessonPlaybackToken;
}

function isLessonPlaybackTokenCurrent(token) {
  return token === lessonPlaybackToken;
}

async function playPreparedAudioUrl(audioUrl) {
  if (!audioUrl) return;
  // 播放前先停旧音频（Phase 3）
  stopLessonAudioPlayback();
  const playbackToken = claimLessonPlaybackToken();
  try {
    const audio = new Audio(audioUrl);
    // Phase 3: 保存当前活跃音频引用
    activePreparedAudio = audio;
    await audio.play();
    // Phase 3: 仅当前token有效时才允许继续播放
    if (!isLessonPlaybackTokenCurrent(playbackToken)) {
      audio.pause();
      audio.src = "";
      activePreparedAudio = null;
      return;
    }
  } catch {
    // fallback - ignore if audio playback fails
    activePreparedAudio = null;
  }
}

// Curriculum state
let currentCurriculumKey = "grade5-volume1";
let currentLessons = [];
let currentCurriculum = null;

async function loadCurriculum(key) {
  currentCurriculumKey = key;
  currentCurriculum = await getCurriculumFull(key);
  currentLessons = await buildLessonsForCurriculum(key);
  state = { ...state, lessonIndex: 0 };
  localStorage.setItem("curriculumKey", key);
}

function initCurriculumFromStorage() {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem("curriculumKey") : null;
  currentCurriculumKey = (saved && isCurriculumAvailable(saved)) ? saved : "grade5-volume1";
}

// Initialize on load (browser only)
if (typeof window !== "undefined") {
  initCurriculumFromStorage();
}

// Async bootstrap after DOM is ready
function bootstrapCurriculum() {
  loadCurriculum(currentCurriculumKey).then(() => {
    if (root) render();
  });
}

const voice = createNarrationPlayer({
  onLineStart: (line, index) => {
    setState({
      ...state,
      voiceStatus: "speaking",
      voiceBackend: voice.backend,
      voiceLineIndex: index,
      slideIndex: index,
      voiceError: "",
    });
  },
  onLineEnd: () => {},
  onFinish: () => {
    setState({
      ...state,
      phase: "interacting",
      voiceStatus: "finished",
      voiceBackend: voice.backend,
    });
  },
  onError: (event) => {
    setState({
      ...state,
      voiceStatus: "error",
      voiceBackend: voice.backend,
      voiceError: event?.error?.message || "语音播放失败",
    });
  },
  onStatusChange: (status, backend) => {
    if (status === "unavailable") {
      setState({
        ...state,
        voiceStatus: status,
        voiceBackend: backend || state.voiceBackend,
      });
      return;
    }

    if (status === "paused" || status === "idle" || status === "finished" || status === "error") {
      setState({
        ...state,
        voiceStatus: status,
        voiceBackend: backend || state.voiceBackend,
      });
      return;
    }

    if (status === "buffering" || status === "speaking") {
      setState({
        ...state,
        voiceStatus: status,
        voiceBackend: backend || state.voiceBackend,
      });
    }
  },
});

function setState(nextState) {
  applyState(nextState);
}

function updateState(updater) {
  applyState(updater(state));
}

function buildTeacherPrepPendingState(slideCount) {
  return {
    status: "preparing",
    percent: 0,
    phaseLabel: "正在生成第 1/5 页讲解文案",
    currentSlide: 1,
    targetSlideCount: Math.min(5, slideCount),
    jobId: "",
    error: "",
  };
}

async function beginPreparedExplanation(lesson, pkg, { directState = false } = {}) {
  const nextTeacherPrep = buildTeacherPrepPendingState(pkg.slides.length);

  if (directState) {
    state = {
      ...state,
      teacherPrep: nextTeacherPrep,
    };
  } else {
    setState({
      ...state,
      teacherPrep: nextTeacherPrep,
    });
  }

  try {
    const started = await startTeacherLessonPrep({
      lessonId: lesson.id,
      knowledgePointId: lesson.knowledgePointId,
      lessonTitle: lesson.title,
      slides: pkg.slides,
    });

    if (!started?.jobId) {
      const nextErrorState = {
        ...state,
        teacherPrep: { ...state.teacherPrep, status: "error", error: "Failed to start prep: no jobId returned" },
      };
      if (directState) {
        state = nextErrorState;
      } else {
        setState(nextErrorState);
      }
      return;
    }

    if (directState) {
      state = {
        ...state,
        teacherPrep: { ...state.teacherPrep, jobId: started.jobId },
      };
    } else {
      setState({
        ...state,
        teacherPrep: { ...state.teacherPrep, jobId: started.jobId },
      });
    }

    await pollTeacherPrepUntilReady(started.jobId, { directState });

    const postPollState = getState();
    if (postPollState.teacherPrep?.status !== "ready") {
      return;
    }

    const firstSlideNarration = getPreparedSlideNarration(postPollState, 0);
    const firstSlideAudio = getPreparedSlideAudio(postPollState, 0);
    const explanationState = advanceFlow(postPollState, { type: "open-explanation" });
    const nextState = {
      ...explanationState,
      teacherPrep: postPollState.teacherPrep,
      teacherLessonPackage: postPollState.teacherLessonPackage,
    };

    if (directState) {
      state = nextState;
    } else {
      setState(nextState);
    }

    if (firstSlideNarration) {
      const nextTeacherSession = {
        ...getTeacherSession(),
        status: "ready",
        mode: "narrating",
        isInterrupted: false,
        teacherMood: "speaking",
        error: "",
        messages: [{ role: "teacher", text: firstSlideNarration }],
      };

      if (directState) {
        state = {
          ...state,
          teacherSession: nextTeacherSession,
        };
      } else {
        setTeacherSession(nextTeacherSession);
      }
    }

    if (firstSlideAudio) {
      void playPreparedAudioUrl(firstSlideAudio);
    } else if (firstSlideNarration) {
      void playTeacherSpeech(firstSlideNarration);
    } else if (!directState && voice.supported) {
      void voice.replay(pkg.narrationTimeline, lesson.id);
    }
  } catch (err) {
    const nextErrorState = {
      ...state,
      teacherPrep: { ...state.teacherPrep, status: "error", error: err.message },
    };
    if (directState) {
      state = nextErrorState;
    } else {
      setState(nextErrorState);
    }
  }
}

export function shouldAutoBeginTeacherSession(prevState, nextState) {
  const nextTeacherSession = nextState.teacherSession || createClassroomState().teacherSession;
  return (
    prevState.phase !== "introducing" &&
    nextState.phase === "introducing" &&
    nextTeacherSession.status === "idle"
  );
}

function applyState(nextState) {
  const prevState = state;
  const willEnterSummarizing = state.phase !== "summarizing" && nextState.phase === "summarizing";
  state = nextState;
  if (willEnterSummarizing) {
    const lesson = getCurrentLesson();
    saveProgress(state.lessonIndex, lesson.id, nextState.completedLessons);
  }
  render();

  if (shouldAutoBeginTeacherSession(prevState, nextState) && currentLessons.length > 0) {
    const lesson = getCurrentLesson();
    if (lesson) {
      const pkg = buildLessonPackage(lesson);
      beginTeacherSession(lesson, pkg);
    }
  }
}

function getCurrentLesson() {
  return currentLessons[state.lessonIndex] || currentLessons[0];
}

function getLessonByIndexProxy(index) {
  const safeIndex = Math.min(Math.max(index, 0), currentLessons.length - 1);
  return currentLessons[safeIndex] || currentLessons[0];
}

function getLessonCountProxy() {
  return currentLessons.length;
}

function getLessonIndexByPointIdProxy(pointId) {
  const index = currentLessons.findIndex((lesson) => lesson.knowledgePointId === pointId);
  return index >= 0 ? index : 0;
}

function getActiveExplanationIndex(currentState) {
  if (Number.isInteger(currentState.voiceLineIndex) && currentState.voiceLineIndex >= 0) {
    return currentState.voiceLineIndex;
  }
  return currentState.slideIndex;
}

function getCurrentView() {
  if (typeof window === "undefined") return "classroom";
  return getLandingViewFromSearch(window.location.search);
}

function renderProjectShowcase() {
  return `
    <div class="project-shell">
      ${renderLandingSections()}
    </div>
  `;
}

function navigateToClassroomView() {
  const url = new URL(window.location.href);
  url.searchParams.set("view", "classroom");
  window.history.pushState({}, "", url);
  render();
}

function applyPageMetadata(view) {
  const metadata = getPageMetadata(view);
  document.title = metadata.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.setAttribute("content", metadata.description);
  }
}

function getSelectedCellsCount() {
  return state.selectedCells.length;
}

function getBoardProgress(boardConfig, state) {
  const { templateKey, interaction } = boardConfig;
  const { correctAnswer } = interaction;

  switch (templateKey) {
    case "fill-blank": {
      const filled = state.blankAnswers.filter(v => v && v.trim()).length;
      const total = Array.isArray(correctAnswer) ? correctAnswer.length : 0;
      return `${filled} / ${total}`;
    }
    case "connection": {
      const connected = state.connections.length;
      const total = Array.isArray(correctAnswer) ? correctAnswer.length : 0;
      return `${connected} / ${total}`;
    }
    case "sorting": {
      // Show how many are in correct position
      const correct = state.currentOrder.filter((v, i) => v === i).length;
      const total = Array.isArray(correctAnswer) ? correctAnswer.length : 0;
      return `${correct} / ${total}`;
    }
    case "drag-drop": {
      const placed = Object.keys(state.placements).length;
      const total = Array.isArray(correctAnswer) ? correctAnswer.length : 0;
      return `${placed} / ${total}`;
    }
    default: {
      const selected = getSelectedCellsCount();
      const target = interaction.targetCount || 0;
      return `${selected} / ${target}`;
    }
  }
}

function getBoardProgressText(templateKey, boardSolved, state) {
  if (boardSolved) {
    return "看板已完成";
  }

  const progress = getBoardProgress({ templateKey, interaction: state }, state);
  const labels = {
    "fill-blank": `已填写 ${progress} 空`,
    "connection": `已完成 ${progress} 组匹配`,
    "sorting": `步骤顺序待确认 ${progress}`,
    "drag-drop": `已放置 ${progress} 项`,
  };

  return labels[templateKey] || `继续点亮格子 (${progress})`;
}

function getBoardCellLabel(interaction, index) {
  if (Array.isArray(interaction.cellLabels) && interaction.cellLabels[index]) {
    return interaction.cellLabels[index];
  }

  return `${index + 1}`;
}

function getBoardCellAriaLabel(interaction, templateKey, index) {
  if (Array.isArray(interaction.cellLabels) && interaction.cellLabels[index]) {
    return interaction.cellLabels[index];
  }

  const labels = {
    "number-line": "刻度",
    "fraction-bar": "份",
    "area-split": "方格",
    "problem-map": "步骤",
    "general-board": "方格",
  };

  return `${labels[templateKey] || "方格"} ${index + 1}`;
}

function renderBoardToolbar(boardConfig) {
  if (!isTeacherMode || !boardConfig.teacherOverrideAllowed) {
    return "";
  }

  const isAutoMode = state.boardTemplateSource === "auto";
  const options = [
    ["", "自动"],
    ...boardConfig.templateOptions.map((templateKey) => [
      templateKey,
      getInteractionTemplateLabel(templateKey),
    ]),
  ];

  return `
    <div class="board-panel__toolbar" aria-label="看板模板切换">
      <span class="board-panel__toolbar-label">模板</span>
      <div class="board-template-chips">
        ${options
            .map(
              ([templateKey, label]) => `
                <button
                  type="button"
                  class="template-chip ${templateKey === "" ? (isAutoMode ? "is-active" : "") : (!isAutoMode && templateKey === boardConfig.templateKey ? "is-active" : "")}"
                  data-action="set-board-template"
                  data-template-key="${templateKey}"
                >
                  ${label}
                </button>
            `,
          )
          .join("")}
      </div>
      <span class="board-panel__toolbar-state">${state.boardTemplateSource === "manual" ? "手动" : "自动"}</span>
    </div>
  `;
}

function renderBoardCell(interaction, templateKey, index, extraClass = "") {
  const selected = state.selectedCells.includes(index);
  const cellLabel = getBoardCellLabel(interaction, index);
  const content =
    templateKey === "number-line"
      ? `
        <span class="board-cell__mark"></span>
        <span class="board-cell__label">${cellLabel}</span>
      `
      : templateKey === "fraction-bar"
        ? `
          <span class="board-cell__label">${index + 1}</span>
          <span class="board-cell__fraction">${selected ? "已点亮" : "点亮这份"}</span>
        `
        : templateKey === "area-split"
          ? `
            <span class="board-cell__label">${cellLabel}</span>
            <span class="board-cell__fraction">${selected ? "已覆盖" : "单位面积"}</span>
          `
          : templateKey === "problem-map"
            ? `
              <span class="board-cell__label">${cellLabel}</span>
              <span class="board-cell__fraction">步骤 ${index + 1}</span>
            `
            : `
              ${selected ? "✓" : cellLabel}
            `;

  return `
    <button
      type="button"
      class="board-cell ${extraClass} ${selected ? "is-selected" : ""}"
      data-cell-index="${index}"
      ${state.phase !== "interacting" ? "disabled" : ""}
      aria-pressed="${selected ? "true" : "false"}"
      aria-label="${getBoardCellAriaLabel(interaction, templateKey, index)}"
    >
      ${content}
    </button>
  `;
}

function renderBoardGrid(interaction, templateKey) {
  const totalCells = interaction.rows * interaction.columns;
  const cells = Array.from({ length: totalCells }, (_, index) =>
    renderBoardCell(interaction, templateKey, index, `board-cell--${templateKey}`),
  ).join("");

  return `
    <div
      class="interaction-board board-grid interaction-board--${templateKey}"
      style="grid-template-columns: repeat(${interaction.columns}, minmax(0, 1fr)); grid-template-rows: repeat(${interaction.rows}, minmax(46px, 1fr));"
    >
      ${cells}
    </div>
  `;
}

function renderBoardBody(boardConfig) {
  const { interaction, templateKey } = boardConfig;
  const totalCells = interaction.rows * interaction.columns;

  if (templateKey === "number-line") {
    return `
      <div class="interaction-board interaction-board--number-line">
        <div class="board-track board-track--number-line" style="--board-columns: ${interaction.columns};">
          ${Array.from({ length: totalCells }, (_, index) => renderBoardCell(interaction, templateKey, index, "board-cell--number-line")).join("")}
        </div>
      </div>
    `;
  }

  if (templateKey === "fraction-bar") {
    return `
      <div class="interaction-board interaction-board--fraction-bar">
        <div class="board-track board-track--fraction-bar" style="--board-columns: ${interaction.columns};">
          ${Array.from({ length: totalCells }, (_, index) => renderBoardCell(interaction, templateKey, index, "board-cell--fraction-bar")).join("")}
        </div>
      </div>
    `;
  }

  if (templateKey === "area-split") {
    return `
      <div class="interaction-board interaction-board--area-split">
        <div class="interaction-board__meta">
          <span>${interaction.rows} 行</span>
          <span>${interaction.columns} 列</span>
        </div>
        ${renderBoardGrid(interaction, templateKey)}
      </div>
    `;
  }

  if (templateKey === "problem-map") {
    return `
      <div class="interaction-board interaction-board--problem-map">
        <div class="problem-map">
          ${Array.from({ length: totalCells }, (_, index) => {
            const connector = index < totalCells - 1 ? `<div class="problem-map__arrow">↓</div>` : "";
            return `
              ${renderBoardCell(interaction, templateKey, index, "board-cell--problem-map")}
              ${connector}
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  // fill-blank template
  if (templateKey === "fill-blank") {
    return renderFillBlankBoard(interaction);
  }

  // New interaction templates
  if (templateKey === "connection") {
    return renderConnectionBoard(interaction);
  }

  if (templateKey === "drag-drop") {
    return renderDragDropBoard(interaction);
  }

  if (templateKey === "sorting") {
    return renderSortingBoard(interaction);
  }

  return `
    <div class="interaction-board interaction-board--general-board">
      ${renderBoardGrid(interaction, templateKey)}
    </div>
  `;
}

// ===== New interaction template render functions =====

function renderConnectionBoard(interaction) {
  const items = interaction.items || [];
  const itemCount = items.length;
  const targetCount = interaction.targetCount || Math.floor(itemCount / 2);
  const currentSource = state.connectionSource;
  const connections = state.connections || [];

  // Group items into two columns (left and right)
  const leftItems = items.slice(0, Math.ceil(itemCount / 2));
  const rightItems = items.slice(Math.ceil(itemCount / 2));

  return `
    <div class="interaction-board interaction-board--connection" data-template="connection">
      <p class="connection-prompt">${interaction.prompt || "把相关的项连起来"}</p>
      <div class="connection-board">
        <div class="connection-column connection-column--left">
          ${leftItems.map((item, idx) => `
            <button
              type="button"
              class="connection-item ${currentSource === idx ? "is-selected" : ""}"
              data-action="select-connection-source"
              data-item-index="${idx}"
            >
              ${item}
            </button>
          `).join("")}
        </div>
        <div class="connection-column connection-column--right">
          ${rightItems.map((item, idx) => {
            const actualIdx = idx + Math.ceil(itemCount / 2);
            return `
              <button
                type="button"
                class="connection-item ${currentSource === actualIdx ? "is-selected" : ""}"
                data-action="select-connection-source"
                data-item-index="${actualIdx}"
              >
                ${item}
              </button>
            `;
          }).join("")}
        </div>
      </div>
      <div class="connection-hint">${interaction.hint || "先点击一个，再点击另一个建立连接"}</div>
    </div>
  `;
}

function renderDragDropBoard(interaction) {
  const items = interaction.items || [];
  const dropZones = interaction.dropZones || [];
  const placements = state.placements || {};

  return `
    <div class="interaction-board interaction-board--drag-drop" data-template="drag-drop">
      <p class="drag-drop-prompt">${interaction.prompt || "把物品拖到正确的位置"}</p>
      <div class="drag-drop-container">
        <div class="drag-items">
          ${items.map((item, idx) => {
            const placedZone = placements[idx];
            const isPlaced = placedZone !== undefined;
            return `
              <div
                class="drag-item ${isPlaced ? "is-placed" : ""}"
                data-action="pick-up-item"
                data-item-index="${idx}"
                draggable="true"
              >
                ${item}
                ${isPlaced ? `<span class="drag-item__zone">→ 位置${placedZone + 1}</span>` : ""}
              </div>
            `;
          }).join("")}
        </div>
        <div class="drop-zones">
          ${dropZones.map((zone, idx) => {
            const placedItemIdx = Object.entries(placements).find(([_, z]) => z === idx)?.[0];
            const placedItem = placedItemIdx !== undefined ? items[parseInt(placedItemIdx, 10)] : null;
            return `
              <div
                class="drop-zone ${placedItem ? "has-item" : ""}"
                data-action="drop-on-zone"
                data-zone-index="${idx}"
              >
                <span class="drop-zone__label">${zone.label || `位置 ${idx + 1}`}</span>
                <span class="drop-zone__item">${placedItem || ""}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      <div class="drag-drop-hint">${interaction.hint || "拖动物品到对应的位置"}</div>
    </div>
  `;
}

function renderSortingBoard(interaction) {
  const items = interaction.items || [];
  const currentOrder = state.currentOrder.length > 0 ? state.currentOrder : items.map((_, i) => i);

  return `
    <div class="interaction-board interaction-board--sorting" data-template="sorting">
      <p class="sorting-prompt">${interaction.prompt || "把以下项目按正确顺序排列"}</p>
      <div class="sorting-list">
        ${currentOrder.map((itemIdx, position) => `
          <div class="sorting-item" data-position="${position}">
            <span class="sorting-item__position">${position + 1}</span>
            <span class="sorting-item__content">${items[itemIdx]}</span>
            <div class="sorting-item__actions">
              <button
                type="button"
                class="sorting-btn"
                data-action="move-sort-item"
                data-from="${position}"
                data-to="${position - 1}"
                ${position === 0 ? "disabled" : ""}
              >↑</button>
              <button
                type="button"
                class="sorting-btn"
                data-action="move-sort-item"
                data-from="${position}"
                data-to="${position + 1}"
                ${position === currentOrder.length - 1 ? "disabled" : ""}
              >↓</button>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="sorting-hint">${interaction.hint || "点击箭头调整顺序"}</div>
    </div>
  `;
}

function renderFillBlankBoard(interaction) {
  const items = interaction.items || [];
  const cellLabels = interaction.cellLabels || [];
  const userValues = state.blankAnswers.length > 0 ? state.blankAnswers : items.map(() => "");

  return `
    <div class="interaction-board interaction-board--fill-blank" data-template="fill-blank">
      <p class="fill-blank-prompt">${interaction.prompt || "请填写正确答案"}</p>
      <div class="fill-blank-list">
        ${items.map((item, index) => {
          const label = cellLabels[index] || `第 ${index + 1} 空`;
          const value = userValues[index] || "";
          return `
            <div class="fill-blank-item" data-index="${index}">
              <span class="fill-blank-item__label">${item}</span>
              <input
                type="text"
                class="fill-blank-item__input"
                data-action="fill-blank-input"
                data-index="${index}"
                value="${value}"
                placeholder="${label}"
                ${state.phase !== "interacting" ? "disabled" : ""}
              />
              <span class="fill-blank-item__hint">${label}</span>
            </div>
          `;
        }).join("")}
      </div>
      <div class="fill-blank-hint">${interaction.hint || "在方框中输入答案"}</div>
    </div>
  `;
}

function getWarmStateLabel(status) {
  const labels = {
    idle: "未预生成",
    warming: "正在预生成",
    ready: "已预生成",
    error: "预生成失败",
  };
  return labels[status] || "未预生成";
}

function renderTeacherPrepPanel(teacherPrep) {
  if (teacherPrep.status !== "preparing" && teacherPrep.status !== "error") return "";
  return `
    <section class="teacher-prep-panel">
      <p class="teacher-prep-panel__title">正在为老师准备前五页讲解... ${teacherPrep.percent}%</p>
      <div class="teacher-prep-panel__bar">
        <div class="teacher-prep-panel__fill" style="width: ${teacherPrep.percent}%"></div>
      </div>
      <p class="teacher-prep-panel__phase">${teacherPrep.phaseLabel}</p>
      ${teacherPrep.error ? `<p class="teacher-prep-panel__error">${teacherPrep.error}</p>` : ""}
    </section>
  `;
}

function warmNarrationLibrary() {
  if (narrationWarmPromise) {
    return narrationWarmPromise;
  }

  narrationWarmState = "warming";
  render();
  narrationWarmPromise = fetch("/api/tts/preload")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Warmup request failed with ${response.status}`);
      }
      return response.json();
    })
    .then(() => {
      narrationWarmState = "ready";
      render();
    })
    .catch(() => {
      narrationWarmState = "error";
      render();
    });

  return narrationWarmPromise;
}

function renderHomeScreen() {
  const currentLessonIndex = state.lessonIndex;

  const unitBlocks = (currentCurriculum?.units || []).map((unit) => {
    const progress = getUnitProgress(unit.id);

    // Calculate completed points count
    const completedPoints = unit.knowledgePoints.filter((point) => {
      const lessonIndex = getLessonIndexByPointIdProxy(point.id);
      return state.completedLessons.includes(lessonIndex);
    }).length;
    const totalPoints = unit.knowledgePoints.length;

    const pointItems = unit.knowledgePoints.map((point) => {
      const lessonIndex = getLessonIndexByPointIdProxy(point.id);
      const isCompleted = state.completedLessons.includes(lessonIndex);
      const isInProgress = lessonIndex === currentLessonIndex;
      const status = isCompleted ? "completed" : (isInProgress ? "in-progress" : "not-started");
      const statusIcon = getStatusIcon(status);

      return `
        <button
          type="button"
          class="kg-point ${status}"
          data-action="jump-to-lesson"
          data-unit-id="${unit.id}"
          data-point-id="${point.id}"
          data-lesson-index="${lessonIndex}"
        >
          <span class="kg-point__icon">${statusIcon}</span>
          <span class="kg-point__title">${point.title}</span>
          ${isInProgress ? '<span class="kg-point__badge">当前</span>' : ""}
        </button>
      `;
    }).join("");

    return `
      <div class="kg-unit" data-unit-id="${unit.id}">
        <button
          type="button"
          class="kg-unit__header"
          data-action="toggle-unit"
          data-unit-id="${unit.id}"
        >
          <span class="kg-unit__toggle">▼</span>
          <span class="kg-unit__title">${unit.title}</span>
          <span class="kg-unit__progress">${completedPoints}/${totalPoints} 知识点</span>
        </button>
        <div class="kg-unit__points">
          ${pointItems}
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="home-screen">
      <header class="home-header">
        <h1 class="home-title">小学数学 AI 课堂</h1>
        <p class="home-subtitle">${currentCurriculum ? `${currentCurriculum.grade}年级${currentCurriculum.volume} · ${currentCurriculum.publisher}` : ""}</p>
      </header>
      ${renderCurriculumSelector()}
      <section class="knowledge-graph">
        <div class="kg-body">
          ${unitBlocks}
        </div>
      </section>
    </div>
    <div class="mode-selector" id="mode-selector" style="display: none;">
      <div class="mode-selector__content">
        <h3 class="mode-selector__title">选择学习模式</h3>
        <p class="mode-selector__point-name" id="selected-point-name"></p>
        <div class="mode-selector__buttons">
          <button
            type="button"
            class="mode-btn"
            data-action="select-learn-mode"
            data-mode="full"
          >
            <span class="mode-btn__icon">📖</span>
            <span class="mode-btn__label">完整学习</span>
            <span class="mode-btn__desc">讲解 → 练习 → 测验</span>
          </button>
          <button
            type="button"
            class="mode-btn"
            data-action="select-learn-mode"
            data-mode="quiz-only"
          >
            <span class="mode-btn__icon">📝</span>
            <span class="mode-btn__label">直接测验</span>
            <span class="mode-btn__desc">跳过讲解，直接挑战</span>
          </button>
        </div>
        <div class="mode-selector__actions">
          <button class="btn btn--secondary" data-action="cancel-mode-select">取消</button>
          <button class="btn btn--primary" data-action="start-learning" id="start-learning-btn" disabled>开始学习</button>
        </div>
      </div>
    </div>
  `;
}

function renderCurriculumSelector() {
  const GRID_ORDER = [
    "grade5-volume1", "grade5-volume2",
    "grade4-volume1", "grade4-volume2",
    "grade3-volume1", "grade3-volume2",
    "grade2-volume1", "grade2-volume2",
    "grade1-volume1", "grade1-volume2",
    "grade6-volume1", "grade6-volume2",
  ];

  const cards = GRID_ORDER.map((key) => {
    const available = isCurriculumAvailable(key);
    const grade = getGradeFromKey(key);
    const volume = getVolumeFromKey(key);
    const isActive = key === currentCurriculumKey;

    if (available) {
      return `
        <button
          type="button"
          class="curriculum-card ${isActive ? "curriculum-card--active" : ""}"
          data-action="select-curriculum"
          data-curriculum-key="${key}"
        >
          <span class="curriculum-card__grade">${grade}年级</span>
          <span class="curriculum-card__volume">${volume}</span>
        </button>
      `;
    }
    return `
      <div class="curriculum-card curriculum-card--reserved" title="即将推出">
        <span class="curriculum-card__lock">🔒</span>
        <span class="curriculum-card__grade">${grade}年级</span>
        <span class="curriculum-card__volume">${volume}</span>
      </div>
    `;
  }).join("");

  return `<div class="curriculum-selector">${cards}</div>`;
}

function getStatusIcon(status) {
  switch (status) {
    case "completed":
      return "✓";
    case "in-progress":
      return "→";
    case "skipped":
      return "⊘";
    default:
      return "○";
  }
}

function renderKnowledgeGraph() {
  const graph = getKnowledgeGraph() || { units: [] };
  const currentLessonIndex = state.lessonIndex;

  // Map existing progress from localStorage graph
  const unitProgressMap = {};
  graph.units.forEach((unit) => {
    unitProgressMap[unit.unitId] = unit;
  });

  const unitBlocks = (currentCurriculum?.units || []).map((unit) => {
    const storedUnit = unitProgressMap[unit.id] || { knowledgePoints: [] };
    const storedPointsMap = {};
    storedUnit.knowledgePoints.forEach((p) => {
      storedPointsMap[p.pointId] = p;
    });

    const progress = getUnitProgress(unit.id);

    const pointItems = unit.knowledgePoints.map((point) => {
      const stored = storedPointsMap[point.id] || {};
      const status = stored.status || "not-started";
      const lessonIndex = stored.lessonIndex ?? getLessonIndexByPointIdProxy(point.id);
      const isCurrent = lessonIndex === currentLessonIndex;

      return `
        <button
          type="button"
          class="kg-point ${status} ${isCurrent ? "is-current" : ""}"
          data-action="jump-to-point"
          data-unit-id="${unit.id}"
          data-point-id="${point.id}"
          data-lesson-index="${lessonIndex}"
        >
          <span class="kg-point__icon">${getStatusIcon(status)}</span>
          <span class="kg-point__title">${point.title}</span>
          ${isCurrent ? '<span class="kg-point__badge">当前</span>' : ""}
        </button>
      `;
    }).join("");

    return `
      <div class="kg-unit" data-unit-id="${unit.id}">
        <button
          type="button"
          class="kg-unit__header"
          data-action="toggle-unit"
          data-unit-id="${unit.id}"
        >
          <span class="kg-unit__toggle">▼</span>
          <span class="kg-unit__title">${unit.title}</span>
          <span class="kg-unit__progress">${progress}%</span>
        </button>
        <div class="kg-unit__points">
          ${pointItems}
        </div>
      </div>
    `;
  }).join("");

  return `
    <section class="knowledge-graph">
      <div class="kg-header">
        <h2>知识图谱导航</h2>
        <p class="kg-header__subtitle">选择知识点开始学习</p>
      </div>
      <div class="kg-body">
        ${unitBlocks}
      </div>
    </section>
  `;
}

function renderEntryCard(lesson, progress = null) {
  if (progress && progress.lastLessonIndex > 0) {
    const resumeLesson = getLessonByIndex(progress.lastLessonIndex);
    return `
    <section class="entry-card">
      <div class="entry-card__copy">
        <p class="eyebrow">继续学习</p>
        <h2>上次学到：${resumeLesson?.title || `第 ${progress.lastLessonIndex + 1} 课`}</h2>
        <p>继续完成这节课的学习</p>
      </div>
      <div class="entry-card__actions">
        <button class="primary-button" type="button" data-action="resume-lesson">
          继续上次学习
        </button>
        <button class="secondary-button" type="button" data-action="start">
          从新课开始
        </button>
        <button class="secondary-button" type="button" data-action="skip-to-quiz" data-lesson-index="${state.lessonIndex}">
          跳过讲解
        </button>
      </div>
    </section>
  `;
  }

  return `
    <section class="entry-card">
      <div class="entry-card__copy">
        <p class="eyebrow">单入口学习</p>
        <h2>${lesson.title}</h2>
        <p>${lesson.focus}</p>
        <div class="entry-card__meta">
          <span>${lesson.teacherGoal}</span>
          <span>${lesson.nextPreview}</span>
        </div>
      </div>
      <div class="entry-card__actions">
        <button class="primary-button" type="button" data-action="start">
          开始今天的数学课
        </button>
        <button class="secondary-button" type="button" data-action="skip-to-quiz" data-lesson-index="${state.lessonIndex}">
          跳过讲解
        </button>
      </div>
    </section>
  `;
}

function renderTeacherPanel(lesson, pkg) {
  const currentNarration = pkg.narrationTimeline[Math.max(state.voiceLineIndex, 0)] || pkg.narrationTimeline[0];
  const voiceReady = voice.supported;
  const isSpeaking = state.voiceStatus === "speaking";
  const isPaused = state.voiceStatus === "paused";

  return `
    <article class="panel teacher-panel">
      <div class="panel__header">
        <div>
          <p class="eyebrow">AI 教师</p>
          <h2>${lesson.title}</h2>
        </div>
        <span class="status-pill">${getPhaseLabel(state.phase)}</span>
      </div>
      <p class="teacher-panel__focus">${lesson.focus}</p>
      <div class="voice-panel">
        <div class="voice-panel__status">
          <strong>${getVoiceStatusLabel(state.voiceStatus, state.voiceBackend)}</strong>
          <span>${state.voiceBackend === "server" ? "服务端音频包已就绪" : voiceReady ? "浏览器语音已就绪" : "当前浏览器不支持自动语音"}</span>
          <span>预生成状态：${getWarmStateLabel(narrationWarmState)}</span>
        </div>
        <div class="voice-panel__actions">
          ${
            voiceReady && state.phase === "explaining"
              ? `
            <button class="secondary-button" type="button" data-action="${isSpeaking ? "pause-voice" : "resume-voice"}">
              ${isSpeaking ? "暂停语音" : "继续语音"}
            </button>
            <button class="secondary-button" type="button" data-action="replay-voice">
              重播讲解
            </button>
          `
              : voiceReady
                ? `
            <button class="secondary-button" type="button" data-action="replay-voice">
              播放讲解
            </button>
          `
                : `<span class="ghost-pill">请查看文字讲解，语音稍后可接服务端 TTS</span>`
          }
        </div>
      </div>
      <ol class="narration-list">
        ${pkg.narration.map((line, index) => `<li class="${state.voiceLineIndex === index ? "is-speaking" : ""}">${line}</li>`).join("")}
      </ol>
      ${
        currentNarration
          ? `<p class="teacher-panel__current">当前讲解：${currentNarration.text}</p>`
          : ""
      }
      ${state.voiceError ? `<p class="teacher-panel__error">${state.voiceError}</p>` : ""}
      <div class="teacher-panel__footer">
        <p class="teacher-panel__hint">${lesson.teacherGoal}</p>
        ${
          state.phase === "introducing"
            ? `<button class="primary-button" type="button" data-action="open-explanation">开始语音讲解</button>`
            : state.phase === "completed"
              ? `<button class="primary-button" type="button" data-action="restart">重新开始</button>`
              : `<span class="ghost-pill">按课堂步骤继续推进</span>`
        }
      </div>
    </article>
  `;
}

function renderSlidePanel(lesson, pkg) {
  const slideCount = pkg.slides.length;
  const currentSlide = pkg.slides[Math.min(state.slideIndex, slideCount - 1)];
  const isExplaining = state.phase === "explaining";
  const voiceReady = voice.supported;

  return `
    <article class="panel slide-panel ${isExplaining ? "is-live" : ""}">
      <div class="panel__header">
        <div>
          <p class="eyebrow">幻灯片</p>
          <h3>${currentSlide.title}</h3>
        </div>
        <span class="status-pill">${currentSlide.order} / ${slideCount}</span>
      </div>
      <div class="slide-card">
        <p class="slide-card__body">${currentSlide.body}</p>
        <p class="slide-card__note">${currentSlide.note}</p>
      </div>
      <div class="slide-card__rail">
        ${pkg.slides
          .map(
            (slide, index) => `
              <button
                type="button"
                class="slide-chip ${index === state.slideIndex ? "is-active" : ""}"
                data-action="jump-slide"
                data-slide-index="${index}"
                ${state.phase === "explaining" || state.phase === "summarizing" ? "" : "disabled"}
              >
                ${index + 1}. ${slide.title}
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="slide-panel__footer">
        <p class="slide-panel__hint">${isExplaining ? "语音会按页自动推进幻灯片，讲完后直接进入交互看板。" : "先开始课堂，再按步骤推进。"}</p>
        ${
          state.phase === "explaining" && !voiceReady
            ? `<button class="primary-button" type="button" data-action="next-slide">手动下一页</button>`
            : `<span class="ghost-pill">语音播放时幻灯片会自动同步</span>`
        }
      </div>
    </article>
  `;
}

function renderBoardPanel(lesson, pkg) {
  const boardConfig = resolveInteractionTemplate(pkg, state.boardTemplateOverride);
  const { interaction, templateKey, template } = boardConfig;
  const boardSolved = isInteractionSolved(state, boardConfig.interaction);
  const toolbar = renderBoardToolbar(boardConfig);

  return `
    <article class="panel board-panel board-panel--${templateKey} ${state.phase === "interacting" ? "is-live" : ""}">
      <div class="panel__header">
        <div>
          <p class="eyebrow">交互看板</p>
          <h3>${template.label}</h3>
        </div>
        <div class="board-panel__header-meta">
          <span class="status-pill">${getBoardProgress(boardConfig, state)}</span>
          <span class="board-panel__template">${getInteractionTemplateLabel(templateKey)}</span>
        </div>
      </div>
      <p class="board-panel__prompt">${interaction.prompt}</p>
      ${toolbar}
      <div class="board-panel__template-container">
        ${renderBoardBody(boardConfig)}
      </div>
      <p class="board-panel__hint">${interaction.hint}</p>
      <div class="board-panel__footer">
        <div class="board-panel__progress ${boardSolved ? "is-complete" : ""}">
          ${getBoardProgressText(templateKey, boardSolved, state)}
        </div>
        <button
          class="primary-button"
          type="button"
          data-action="enter-quiz"
          ${state.phase === "interacting" && boardSolved ? "" : "disabled"}
        >
          进入测验
        </button>
      </div>
    </article>
  `;
}

function renderQuizPanel(lesson, pkg) {
  const quizChain = pkg.quizChain.length > 0 ? pkg.quizChain : [pkg.quiz];
  const quizStepIndex = Math.min(state.quizStepIndex, quizChain.length - 1);
  const activeQuiz = quizChain[quizStepIndex];
  const hasMoreQuizQuestions = quizStepIndex < quizChain.length - 1;
  const feedback = state.lastQuizResult ? state.lastQuizResult.feedback : "选择一个答案，提交后马上看结果。";
  const answeredCorrectly = Boolean(state.lastQuizResult?.correct);
  const questionText = activeQuiz.prompt || activeQuiz.question;

  if (state.phase === "correcting" && state.guideQuestions.length > 0) {
    return renderGuidePanel(lesson);
  }

  return `
    <article class="panel quiz-panel ${state.phase === "quizzing" ? "is-live" : ""}">
      <div class="panel__header">
        <div>
          <p class="eyebrow">随堂测验</p>
          <h3>检查一下是否真的听懂了</h3>
        </div>
        <span class="status-pill">第 ${quizStepIndex + 1} / ${quizChain.length} 题</span>
      </div>
      <div class="quiz-panel__difficulty">
        <span>${activeQuiz.difficulty || 1} 星</span>
        <strong>${activeQuiz.difficultyLabel || "概念识别"}</strong>
        <em>${activeQuiz.skillTarget || lesson.objective}</em>
      </div>
      <p class="quiz-panel__question">${questionText}</p>
      <div class="quiz-options">
        ${activeQuiz.options
          .map(
            (option, index) => `
              <button
                type="button"
                class="quiz-option ${state.selectedQuizIndex === index ? "is-selected" : ""}"
                data-answer-index="${index}"
                ${state.phase === "quizzing" && !answeredCorrectly ? "" : "disabled"}
              >
                <span class="quiz-option__index">${index + 1}</span>
                <span class="quiz-option__text">${option}</span>
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="quiz-panel__feedback ${state.lastQuizResult?.correct ? "is-correct" : ""}">
        ${feedback}
      </div>
      <div class="quiz-panel__footer">
        ${
          state.phase === "quizzing" && !answeredCorrectly
            ? `<button class="primary-button" type="button" data-action="submit-quiz">提交答案</button>`
            : ""
        }
        ${
          state.phase === "quizzing" && answeredCorrectly && hasMoreQuizQuestions
            ? `<button class="primary-button" type="button" data-action="next-quiz-question">下一题</button>`
            : ""
        }
      </div>
      <p class="quiz-panel__meta">
        默认题链按 1 星、2 星、3 星递进，错题后会回到当前题继续巩固。
      </p>
    </article>
  `;
}

function renderGuidePanel(lesson) {
  const guideQuestions = state.guideQuestions;
  const guideStepIndex = state.correctionStepIndex;
  const activeGuide = guideQuestions[guideStepIndex] || guideQuestions[0];
  const isLastGuide = guideStepIndex >= guideQuestions.length - 1;
  const feedback = state.lastQuizResult ? state.lastQuizResult.feedback : "选择一个答案，提交后马上看结果。";
  const answeredCorrectly = Boolean(state.lastQuizResult?.correct);

  return `
    <article class="panel quiz-panel is-live">
      <div class="panel__header">
        <div>
          <p class="eyebrow">引导纠错</p>
          <h3>借助引导题再想一想</h3>
        </div>
        <span class="status-pill">第 ${guideStepIndex + 1} / ${guideQuestions.length} 题 · ⭐⭐${activeGuide.difficulty} 星</span>
      </div>
      <div class="quiz-panel__difficulty">
        <span>${activeGuide.difficulty} 星</span>
        <strong>${activeGuide.difficultyLabel}</strong>
        <em>${activeGuide.misconception ? `常见错因：${activeGuide.misconception}` : activeGuide.skillTarget}</em>
      </div>
      <p class="quiz-panel__question">${activeGuide.prompt}</p>
      <div class="quiz-options">
        ${activeGuide.options
          .map(
            (option, index) => `
              <button
                type="button"
                class="quiz-option ${state.selectedQuizIndex === index ? "is-selected" : ""}"
                data-answer-index="${index}"
                ${!answeredCorrectly ? "" : "disabled"}
              >
                <span class="quiz-option__index">${index + 1}</span>
                <span class="quiz-option__text">${option}</span>
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="quiz-panel__feedback ${state.lastQuizResult?.correct ? "is-correct" : ""}">
        ${feedback}
      </div>
      <div class="quiz-panel__footer">
        ${
          !answeredCorrectly
            ? `<button class="primary-button" type="button" data-action="submit-guide">提交答案</button>`
            : `<button class="primary-button" type="button" data-action="next-guide">${isLastGuide ? "重新挑战原题" : "下一题引导"}</button>`
        }
      </div>
      <p class="quiz-panel__meta">
        做完引导题，帮助你理解这道题背后的概念。
      </p>
    </article>
  `;
}

function renderSummaryPanel(lesson, pkg) {
  const result = state.lastQuizResult;
  const mastery = summarizeLessonOutcome({
    quizAttempt: state.quizAttempt,
    correct: Boolean(result?.correct),
  });
  const nextLesson = lessons[state.lessonIndex + 1];
  const nextLabel =
    state.phase === "summarizing"
      ? nextLesson
        ? "进入下一课"
        : "完成课程"
      : "重新开始";

  return `
    <article class="panel summary-panel ${state.phase === "summarizing" || state.phase === "completed" ? "is-live" : ""}">
      <div class="panel__header">
        <div>
          <p class="eyebrow">课堂总结</p>
          <h3>${lesson.title}</h3>
        </div>
        <span class="status-pill">${mastery}</span>
      </div>
      <div class="summary-card">
        <p class="summary-card__text">${lesson.summary}</p>
        <p class="summary-card__hint">${lesson.masteryHint}</p>
        <div class="summary-card__metric">
          <span>当前反馈</span>
          <strong>${result ? result.feedback : lesson.nextPreview}</strong>
        </div>
        <div class="summary-card__metric">
          <span>学习状态</span>
          <strong>${mastery}</strong>
        </div>
        <div class="summary-card__metric">
          <span>下一步</span>
          <strong>${nextLesson ? nextLesson.title : "全部课程已完成"}</strong>
        </div>
      </div>
      <div class="summary-panel__footer">
        ${
          state.phase === "summarizing"
            ? `<button class="primary-button" type="button" data-action="next-lesson">${nextLabel}</button>`
            : state.phase === "completed"
              ? `<button class="primary-button" type="button" data-action="restart">${nextLabel}</button>`
              : `<span class="ghost-pill">${pkg.nextPreview}</span>`
        }
      </div>
    </article>
  `;
}


function render() {
  const view = getCurrentView();
  applyPageMetadata(view);

  if (view === "project") {
    root.innerHTML = `
      <main class="landing-page">
        ${renderProjectShowcase()}
      </main>
    `;
    return;
  }

  // Wait for curriculum to load before rendering classroom view
  if (state.phase === "idle" && currentLessons.length === 0) {
    root.innerHTML = `<main class="app-shell classroom-app"><div class="loading">加载中...</div></main>`;
    return;
  }

  const lesson = getCurrentLesson();
  if (!lesson) {
    root.innerHTML = `
      <main class="app-shell classroom-app" data-phase="idle">
        <div class="home-screen">
          <header class="home-header">
            <h1 class="home-title">小学数学 AI 课堂</h1>
            <p class="home-subtitle">${currentCurriculum ? `${currentCurriculum.grade}年级${currentCurriculum.volume} · ${currentCurriculum.publisher}` : ""}</p>
          </header>
          ${renderCurriculumSelector()}
          <p style="text-align:center;padding:2rem;color:#757575;">正在加载课程内容...</p>
        </div>
      </main>
    `;
    return;
  }

  const pkg = buildLessonPackage(lesson);

  root.innerHTML = `
    <main class="app-shell classroom-app" data-mode="${isTeacherMode ? "teacher" : "student"}">
      ${renderPhaseProgressDots()}
      ${renderCurrentPhase(lesson, pkg)}
    </main>
  `;
}

function renderPhaseProgressDots() {
  const phaseOrder = ["introducing", "explaining", "interacting", "quizzing"];
  const currentIndex = phaseOrder.indexOf(state.phase);

  // idle 状态不显示
  if (state.phase === "idle" || state.phase === "completed") {
    return "";
  }

  const dots = phaseOrder.map((phase, index) => {
    let className = "phase-progress__dot";
    if (index === currentIndex) {
      className += " phase-progress__dot--active";
    } else if (index < currentIndex) {
      className += " phase-progress__dot--completed";
    }
    return `<div class="${className}"></div>`;
  }).join("");

  return `<div class="phase-progress">${dots}</div>`;
}

function renderCurrentPhase(lesson, pkg) {
  switch (state.phase) {
    case "idle":
      return renderHomeScreen();
    case "introducing":
    case "explaining":
      return renderSlidePhase(lesson, pkg);
    case "interacting":
      return renderInteractPhase(lesson, pkg);
    case "quizzing":
    case "correcting":
      return renderQuizPhase(lesson, pkg);
    case "summarizing":
      return renderSummaryPhase(lesson, pkg);
    case "completed":
      return renderCompletedPhase(lesson, pkg);
    default:
      return renderAISpeakingPhase(lesson, pkg);
  }
}

function renderAISpeakingPhase(lesson, pkg) {
  const currentSlide = pkg.slides[state.slideIndex] || pkg.slides[0];
  const isSpeaking = state.voiceStatus === "speaking" || state.voiceStatus === "buffering";

  return `
    <div class="phase-container phase-container--ai">
      <div class="phase-content">
        <div class="ai-avatar ${isSpeaking ? 'ai-avatar--speaking' : ''}">
          <span class="ai-avatar__icon">👩‍🏫</span>
          ${isSpeaking ? `
            <div class="ai-wave">
              <div class="ai-wave__bar"></div>
              <div class="ai-wave__bar"></div>
              <div class="ai-wave__bar"></div>
              <div class="ai-wave__bar"></div>
              <div class="ai-wave__bar"></div>
            </div>
          ` : ""}
        </div>

        ${(() => {
          const visual = getActiveVisual({
            lesson,
            quiz: pkg.quiz,
            phase: "speaking",
            slideIndex: getActiveExplanationIndex(state) || 0
          });
          return renderVisualBlock(visual);
        })()}

        <div class="ai-title">${lesson.title}</div>

        <div class="ai-text">
          ${currentSlide.body}
        </div>

        ${currentSlide.note ? `
          <div class="ai-note">📝 ${currentSlide.note}</div>
        ` : ""}
      </div>

      <div class="phase-actions">
        <button class="btn btn--secondary" data-action="skip-ai">
          跳过讲解
        </button>
        <button class="btn btn--primary" data-action="continue-ai">
          ${isSpeaking ? "继续" : "开始讲解"}
        </button>
      </div>
    </div>
  `;
}

function renderSlidePhase(lesson, pkg) {
  const currentSlide = pkg.slides[state.slideIndex];
  const isLastSlide = state.slideIndex >= pkg.slides.length - 1;
  const typeLabels = {
    intro: "引入",
    concept: "概念",
    feature: "特点",
    example: "示例",
    application: "应用",
  };

  const visual = getActiveVisual({
    lesson,
    quiz: pkg.quiz,
    phase: "slides",
    slideIndex: getActiveExplanationIndex(state)
  });

  const teacherPrepPanel = renderTeacherPrepPanel(state.teacherPrep);

  // Dual-column layout: slide content (left, 65-72%) + teacher panel (right, 28-35%)
  return `
    <div class="phase-container phase-container--slides">
      <div class="slides-dual-layout">
        <div class="slides-main-column">
          <div class="slide-header">
            <span class="slide-num">${state.slideIndex + 1} / ${pkg.slides.length}</span>
            <span class="slide-type">${typeLabels[currentSlide.type] || ""}</span>
          </div>

          ${renderVisualBlock(visual)}

          <h2 class="slide-title">${currentSlide.title}</h2>

          <div class="slide-body">
            <p>${currentSlide.body}</p>
          </div>

          ${currentSlide.note ? `
            <div class="slide-note">📝 ${currentSlide.note}</div>
          ` : ""}
        </div>

        <aside class="slides-teacher-column">
          ${teacherPrepPanel || renderTeacherSessionBlockWithIndicator(state.teacherSession.status !== "idle" ? state.teacherSession : null)}
        </aside>
      </div>

      <div class="slide-nav">
        <button
          class="slide-nav__btn"
          data-action="prev-slide"
          ${state.slideIndex === 0 ? "disabled" : ""}
        >
          ←
        </button>
        <button
          class="slide-nav__btn slide-nav__btn--primary"
          data-action="${isLastSlide ? 'finish-slides' : 'next-slide'}"
        >
          ${isLastSlide ? "完成" : "→"}
        </button>
      </div>
    </div>
  `;
}

function renderTeacherSessionBlockWithIndicator(session) {
  // For inline display in slides phase - includes current slide indicator
  const displaySession = session || {
    status: "ready",
    mode: "narrating",
    isInterrupted: false,
    messages: [],
    teacherMood: "idle",
  };
  const inlineSession = {
    ...displaySession,
    showFullTranscript: true,
  };

  const currentPageIndicator = `第 ${state.slideIndex + 1} 页讲解中`;

  return `
    <div class="teacher-session-inline">
      <div class="teacher-session-inline__header">
        <span class="teacher-session-inline__page">${currentPageIndicator}</span>
      </div>
      <div class="teacher-session-inline__body">
        ${renderTeacherSessionBlock(inlineSession)}
      </div>
    </div>
  `;
}

function renderTeacherSessionInline() {
  if (state.teacherSession.status !== "idle") {
    return renderTeacherSessionBlock(state.teacherSession);
  }
  // Render prepared narration from teacherLessonPackage for slides 0-4
  if (state.slideIndex < 5 && state.teacherLessonPackage?.slides) {
    const preparedNarration = getPreparedSlideNarration(state, state.slideIndex);
    if (preparedNarration) {
      const fakeSession = {
        status: "ready",
        mode: "narrating",
        isInterrupted: false,
        messages: [{ role: "teacher", text: preparedNarration }],
        teacherMood: "speaking",
      };
      return renderTeacherSessionBlock(fakeSession);
    }
  }
  return "";
}

function shouldRenderInteractiveBoard(lesson) {
  if (lesson.visual?.domain) {
    return false;
  }

  return shouldUseInteractiveBoard(lesson.knowledgePointId);
}

function renderInteractPhase(lesson, pkg) {
  const boardConfig = resolveInteractionTemplate(lesson, state.boardTemplateOverride);
  const { interaction, templateKey, template } = boardConfig;

  // Migrated lessons with visual.domain skip the generic board in interact phase
  if (!shouldRenderInteractiveBoard(lesson)) {
    const visual = getActiveVisual({ lesson, quiz: pkg.quiz, phase: "interact", slideIndex: getActiveExplanationIndex(state) || 0 });
    return `
      <div class="phase-container phase-container--interact">
        <div class="phase-content">
          <div class="interact-header">
            <span class="interact-label">图示理解</span>
            <h2 class="interact-title">${interaction.conceptAction.split("。")[0]}</h2>
            <p class="interact-prompt">${interaction.prompt}</p>
          </div>
          ${renderVisualBlock(visual)}
        </div>
        <div class="phase-actions">
          <button class="btn btn--primary" data-action="submit-board">进入练习</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="phase-container phase-container--interact">
      <div class="phase-content">
        <div class="interact-header">
          <span class="interact-label">${template.label}</span>
          <h2 class="interact-title">${interaction.conceptAction.split("。")[0]}</h2>
          <p class="interact-prompt">${interaction.prompt}</p>
        </div>

        <div class="interact-board">
          ${renderBoardBody(boardConfig)}
        </div>
      </div>

      <div class="phase-actions">
        <button class="btn btn--secondary" data-action="reset-board">
          重置
        </button>
        <button class="btn btn--primary" data-action="submit-board">
          完成练习
        </button>
      </div>
    </div>
  `;
}

function renderQuizPhase(lesson, pkg) {
  const quizChain = pkg.quizChain.length > 0 ? pkg.quizChain : [pkg.quiz];
  const quizStepIndex = Math.min(state.quizStepIndex, quizChain.length - 1);
  const activeQuiz = quizChain[quizStepIndex];
  const difficultyLabels = ["", "⭐ 概念识别", "⭐⭐ 直接套用", "⭐⭐⭐ 轻度变式", "⭐⭐⭐⭐ 多步判断", "⭐⭐⭐⭐⭐ 综合易错"];

  if (!activeQuiz) {
    return renderSummaryPhase(lesson, pkg);
  }

  const visual = getActiveVisual({
    lesson,
    quiz: activeQuiz,
    phase: "quiz",
    slideIndex: quizStepIndex
  });

  // Branch UI based on question type
  if (activeQuiz.type === "fill-blank") {
    return renderFillBlankQuizPhase(activeQuiz, quizChain, quizStepIndex, visual, difficultyLabels);
  }

  if (activeQuiz.type === "connection") {
    return renderConnectionQuizPhase(activeQuiz, quizChain, quizStepIndex, visual, difficultyLabels);
  }

  // Default: choice type
  // 检查选项是否存在
  const hasOptions = Array.isArray(activeQuiz.options) && activeQuiz.options.length > 0;

  if (!hasOptions) {
    return `
      <div class="phase-container phase-container--quiz">
        <div class="phase-content">
          <div class="quiz-error">
            <p>题目配置错误：缺少选项</p>
            <p class="quiz-error__hint">请联系教师或检查题目数据</p>
          </div>
        </div>
        <div class="phase-actions">
          <button class="btn btn--secondary" data-action="skip-board">跳过</button>
          <button class="btn btn--primary" data-action="next-lesson">下一课</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="phase-container phase-container--quiz">
      <div class="phase-content">
        <div class="quiz-header">
          <span class="quiz-progress">第 ${quizStepIndex + 1} 题 / 共 ${quizChain.length} 题</span>
          <span class="quiz-difficulty">${difficultyLabels[activeQuiz.difficulty] || ""}</span>
        </div>

        ${renderVisualBlock(visual)}

        <div class="quiz-question">
          <p>${activeQuiz.question || activeQuiz.prompt}</p>
        </div>

        <div class="quiz-options">
          ${activeQuiz.options.map((option, index) => `
            <div
              class="quiz-option ${state.selectedQuizIndex === index ? "quiz-option--selected" : ""}"
              data-action="select-quiz-option"
              data-option-index="${index}"
            >
              <span class="quiz-option__label">${option}</span>
            </div>
          `).join("")}
        </div>

        ${state.lastQuizResult ? `
          <div class="quiz-feedback ${state.lastQuizResult.correct ? "quiz-feedback--correct" : "quiz-feedback--wrong"}">
            ${state.lastQuizResult.correct ? "✓ 回答正确！" : "✗ 回答错误"}
            ${!state.lastQuizResult.correct && activeQuiz.explanation ? `
              <p class="quiz-explanation">${activeQuiz.explanation}</p>
            ` : ""}
          </div>
        ` : ""}
      </div>

      <div class="phase-actions">
        ${
          !state.lastQuizResult?.correct
            ? `<button class="btn btn--primary" data-action="submit-quiz" ${state.selectedQuizIndex === null ? "disabled" : ""}>确认答案</button>`
            : state.quizStepIndex < quizChain.length - 1
              ? `<button class="btn btn--primary" data-action="next-quiz-question">下一题</button>`
              : `<button class="btn btn--primary" data-action="next-lesson">完成</button>`
        }
      </div>
    </div>
  `;
}

function renderFillBlankQuizPhase(activeQuiz, quizChain, quizStepIndex, visual, difficultyLabels) {
  const userValues = state.blankAnswers || [];
  const items = activeQuiz.interaction?.items || [];

  return `
    <div class="phase-container phase-container--quiz">
      <div class="phase-content">
        <div class="quiz-header">
          <span class="quiz-progress">第 ${quizStepIndex + 1} 题 / 共 ${quizChain.length} 题</span>
          <span class="quiz-difficulty">${difficultyLabels[activeQuiz.difficulty] || ""}</span>
        </div>

        ${renderVisualBlock(visual)}

        <div class="quiz-question">
          <p>${activeQuiz.question || activeQuiz.prompt}</p>
        </div>

        <div class="fill-blank-quiz">
          ${items.map((item, index) => `
            <div class="fill-blank-quiz-item">
              <span class="fill-blank-quiz-item__label">${item}</span>
              <input
                type="text"
                class="fill-blank-quiz-item__input"
                data-action="fill-blank-quiz-input"
                data-index="${index}"
                value="${userValues[index] || ""}"
                placeholder="请输入答案"
                ${state.phase === "quizzing" && !state.lastQuizResult?.correct ? "" : "disabled"}
              />
            </div>
          `).join("")}
        </div>

        ${state.lastQuizResult ? `
          <div class="quiz-feedback ${state.lastQuizResult.correct ? "quiz-feedback--correct" : "quiz-feedback--wrong"}">
            ${state.lastQuizResult.correct ? "✓ 回答正确！" : "✗ 回答错误"}
            ${!state.lastQuizResult.correct && activeQuiz.explanation ? `
              <p class="quiz-explanation">${activeQuiz.explanation}</p>
            ` : ""}
          </div>
        ` : ""}
      </div>

      <div class="phase-actions">
        ${
          !state.lastQuizResult?.correct
            ? `<button class="btn btn--primary" data-action="submit-quiz">确认答案</button>`
            : state.quizStepIndex < quizChain.length - 1
              ? `<button class="btn btn--primary" data-action="next-quiz-question">下一题</button>`
              : `<button class="btn btn--primary" data-action="next-lesson">完成</button>`
        }
      </div>
    </div>
  `;
}

function renderConnectionQuizPhase(activeQuiz, quizChain, quizStepIndex, visual, difficultyLabels) {
  const explicitLeftItems = activeQuiz.interaction?.leftItems || [];
  const explicitRightItems = activeQuiz.interaction?.rightItems || [];
  const derivedItems = activeQuiz.interaction?.items || [];
  const leftItems = explicitLeftItems.length > 0
    ? explicitLeftItems
    : derivedItems.slice(0, Math.ceil(derivedItems.length / 2));
  const rightItems = explicitRightItems.length > 0
    ? explicitRightItems
    : derivedItems.slice(Math.ceil(derivedItems.length / 2));
  const itemCount = leftItems.length + rightItems.length;
  const currentSource = state.connectionSource;
  const connections = state.connections || [];

  return `
    <div class="phase-container phase-container--quiz">
      <div class="phase-content">
        <div class="quiz-header">
          <span class="quiz-progress">第 ${quizStepIndex + 1} 题 / 共 ${quizChain.length} 题</span>
          <span class="quiz-difficulty">${difficultyLabels[activeQuiz.difficulty] || ""}</span>
        </div>

        ${renderVisualBlock(visual)}

        <div class="quiz-question">
          <p>${activeQuiz.question || activeQuiz.prompt}</p>
        </div>

        <div class="connection-quiz">
          <p class="connection-quiz-prompt">${activeQuiz.interaction?.prompt || "把相关的项连起来"}</p>
          <div class="connection-quiz-board">
            <div class="connection-quiz-column connection-quiz-column--left">
              ${leftItems.map((item, idx) => `
                <button
                  type="button"
                  class="connection-quiz-item ${currentSource === idx ? "is-selected" : ""}"
                  data-action="select-connection-source"
                  data-item-index="${idx}"
                  ${state.phase === "quizzing" && !state.lastQuizResult?.correct ? "" : "disabled"}
                >
                  ${item}
                </button>
              `).join("")}
            </div>
            <div class="connection-quiz-column connection-quiz-column--right">
              ${rightItems.map((item, idx) => {
                const actualIdx = idx + leftItems.length;
                return `
                  <button
                    type="button"
                    class="connection-quiz-item ${currentSource === actualIdx ? "is-selected" : ""}"
                    data-action="select-connection-source"
                    data-item-index="${actualIdx}"
                    ${state.phase === "quizzing" && !state.lastQuizResult?.correct ? "" : "disabled"}
                  >
                    ${item}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
          <div class="connection-quiz-hint">${activeQuiz.interaction?.hint || "先点击一个，再点击另一个建立连接"}</div>
        </div>

        ${state.lastQuizResult ? `
          <div class="quiz-feedback ${state.lastQuizResult.correct ? "quiz-feedback--correct" : "quiz-feedback--wrong"}">
            ${state.lastQuizResult.correct ? "✓ 回答正确！" : "✗ 回答错误"}
            ${!state.lastQuizResult.correct && activeQuiz.explanation ? `
              <p class="quiz-explanation">${activeQuiz.explanation}</p>
            ` : ""}
          </div>
        ` : ""}
      </div>

      <div class="phase-actions">
        ${
          !state.lastQuizResult?.correct
            ? `<button class="btn btn--primary" data-action="submit-quiz">确认答案</button>`
            : state.quizStepIndex < quizChain.length - 1
              ? `<button class="btn btn--primary" data-action="next-quiz-question">下一题</button>`
              : `<button class="btn btn--primary" data-action="next-lesson">完成</button>`
        }
      </div>
    </div>
  `;
}

function renderSummaryPhase(lesson, pkg) {
  return `
    <div class="phase-container phase-container--summary">
      <div class="phase-content">
        <div class="summary-icon">📚</div>
        <h2 class="summary-title">课堂总结</h2>
        <p class="summary-text">${lesson.summary || "你已经完成了本课的学习！"}</p>

        ${lesson.masteryHint ? `
          <div class="summary-hint">
            <span class="summary-hint__label">💡 记住：</span>
            ${lesson.masteryHint}
          </div>
        ` : ""}
      </div>

      <div class="phase-actions">
        <button class="btn btn--primary" data-action="next-lesson">
          下一课
        </button>
      </div>
    </div>
  `;
}

function renderCompletedPhase(lesson, pkg) {
  return `
    <div class="phase-container phase-container--completed">
      <div class="phase-content">
        <div class="completed-icon">🎉</div>
        <h2 class="completed-title">太棒了！</h2>
        <p class="completed-text">你已经完成了「${lesson.title}」的学习！</p>

        ${lesson.nextPreview ? `
          <div class="completed-next">
            <span class="completed-next__label">下一课预告：</span>
            ${lesson.nextPreview}
          </div>
        ` : ""}
      </div>

      <div class="phase-actions">
        <button class="btn btn--secondary" data-action="back-to-home">
          返回首页
        </button>
        <button class="btn btn--primary" data-action="next-lesson">
          继续学习
        </button>
      </div>
    </div>
  `;
}

async function handleClick(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const linkTarget = target.closest("[data-action='open-classroom-demo']");
  if (linkTarget instanceof HTMLElement) {
    navigateToClassroomView();
    return;
  }

  const actionTarget = target.closest("[data-action]");
  if (actionTarget instanceof HTMLElement) {
    const action = actionTarget.dataset.action;
    const lesson = getCurrentLesson();
    const pkg = buildLessonPackage(lesson);

    if (action === "start") {
      updateState((current) => advanceFlow(current, { type: "start" }));
      return;
    }

    if (action === "skip-to-quiz") {
      const lessonIndex = Number(actionTarget.dataset.lessonIndex ?? state.lessonIndex);
      updateState((current) =>
        advanceFlow(current, {
          type: "skip-to-quiz",
          lessonIndex,
        }),
      );
      return;
    }

    if (action === "resume-lesson") {
      const progress = getProgress();
      if (progress) {
        updateState((current) =>
          advanceFlow(current, { type: "start-from-lesson", lessonIndex: progress.lastLessonIndex }),
        );
      } else {
        updateState((current) => advanceFlow(current, { type: "start" }));
      }
      return;
    }

    if (action === "open-explanation") {
      // Phase 5: 打开讲解时先停旧音频
      stopLessonAudioPlayback();
      void beginPreparedExplanation(lesson, pkg);
      return;
    }

    if (action === "prev-slide") {
      // Phase 5: 翻页时先停旧音频
      stopLessonAudioPlayback();
      if (state.slideIndex > 0) {
        const prevIndex = state.slideIndex - 1;
        setState({
          ...state,
          slideIndex: prevIndex,
          voiceLineIndex: prevIndex,
        });
        if (state.voiceStatus === "speaking" || state.voiceStatus === "paused") {
          void voice.seek(pkg.narrationTimeline, lesson.id, prevIndex);
        }
        // Use pre-generated narration/audio for slides 0-4 when available
        if (prevIndex < 5 && state.teacherLessonPackage?.slides) {
          const preparedNarration = getPreparedSlideNarration(state, prevIndex);
          const preparedAudio = getPreparedSlideAudio(state, prevIndex);
          if (preparedNarration || preparedAudio) {
            const narration = preparedNarration || "";
            const fakeSession = {
              mode: "narrating",
              messages: [...(state.teacherSession?.messages || []), { role: "teacher", text: narration }],
            };
            setTeacherSession(fakeSession);
            if (preparedAudio) {
              void playPreparedAudioUrl(preparedAudio);
            } else if (narration) {
              void playTeacherSpeech(narration, { exclusiveLessonPlayback: true });
            }
          }
        } else if (state.teacherSession?.sessionId) {
          // Fallback: sync current slide to teacher agent and get new narration
          const slide = pkg.slides[prevIndex];
          const result = await updateTeacherSlide({
            sessionId: state.teacherSession.sessionId,
            slideIndex: prevIndex,
            slideTitle: slide.title,
            slideBody: slide.body,
            slideNote: slide.note,
          });
          if (result?.narration) {
            const session = getTeacherSession();
            setTeacherSession({
              messages: [...session.messages, { role: "teacher", text: result.narration }],
            });
            void playTeacherSpeech(result.narration, { exclusiveLessonPlayback: true });
          }
        }
      }
      return;
    }

    if (action === "next-slide") {
      // Phase 5: 翻页时先停旧音频
      stopLessonAudioPlayback();
      const isLastSlide = state.slideIndex >= pkg.slides.length - 1;
      if (!isLastSlide) {
        const nextIndex = Math.min(state.slideIndex + 1, pkg.slides.length - 1);
        setState({
          ...state,
          slideIndex: nextIndex,
          voiceLineIndex: nextIndex,
        });
        if (state.voiceStatus === "speaking" || state.voiceStatus === "paused") {
          void voice.seek(pkg.narrationTimeline, lesson.id, nextIndex);
        }
        // Use pre-generated narration/audio for slides 0-4 when available
        if (nextIndex < 5 && state.teacherLessonPackage?.slides) {
          const preparedNarration = getPreparedSlideNarration(state, nextIndex);
          const preparedAudio = getPreparedSlideAudio(state, nextIndex);
          if (preparedNarration || preparedAudio) {
            const narration = preparedNarration || "";
            const fakeSession = {
              mode: "narrating",
              messages: [...(state.teacherSession?.messages || []), { role: "teacher", text: narration }],
            };
            setTeacherSession(fakeSession);
            if (preparedAudio) {
              void playPreparedAudioUrl(preparedAudio);
            } else if (narration) {
              void playTeacherSpeech(narration, { exclusiveLessonPlayback: true });
            }
          }
        } else if (state.teacherSession?.sessionId) {
          // Fallback: sync current slide to teacher agent and get new narration
          const slide = pkg.slides[nextIndex];
          const result = await updateTeacherSlide({
            sessionId: state.teacherSession.sessionId,
            slideIndex: nextIndex,
            slideTitle: slide.title,
            slideBody: slide.body,
            slideNote: slide.note,
          });
          if (result?.narration) {
            const session = getTeacherSession();
            setTeacherSession({
              messages: [...session.messages, { role: "teacher", text: result.narration }],
            });
            void playTeacherSpeech(result.narration, { exclusiveLessonPlayback: true });
          }
        }
        return;
      }

      updateState((current) =>
        advanceFlow(current, {
          type: "next-slide",
          isLastSlide: true,
          slideCount: pkg.slides.length,
        }),
      );
      return;
    }

    if (action === "finish-slides") {
      // Phase 5: 完成slides时先停旧音频
      stopLessonAudioPlayback();
      updateState((current) =>
        advanceFlow(current, {
          type: "next-slide",
          isLastSlide: true,
          slideCount: pkg.slides.length,
        }),
      );
      return;
    }

    if (action === "pause-voice") {
      voice.pause();
      return;
    }

    if (action === "resume-voice") {
      voice.resume();
      return;
    }

    if (action === "interrupt-teacher") {
      // Phase 5: 打断老师时先停旧音频
      stopLessonAudioPlayback();
      voice.pause();
      setTeacherSession({
        mode: "interrupted",
        isInterrupted: true,
        teacherMood: "listening",
      });
      return;
    }

    if (action === "resume-teacher") {
      voice.resume();
      setTeacherSession({
        mode: "narrating",
        isInterrupted: false,
        teacherMood: "speaking",
      });
      return;
    }

    if (action === "show-teacher-question") {
      setTeacherSession({
        mode: "asking",
        isInterrupted: true,
        teacherMood: "listening",
      });
      return;
    }

    if (action === "ask-teacher-prompt") {
      const presetQuestion = actionTarget.dataset.prompt || "";
      setTeacherSession({
        mode: "asking",
        isInterrupted: true,
        teacherMood: "listening",
        pendingQuestion: presetQuestion,
      });
      return;
    }

    if (action === "submit-teacher-question") {
      const textarea = document.querySelector('[name="teacherQuestion"]');
      if (textarea && textarea.value.trim()) {
        const question = textarea.value.trim();
        submitTeacherQuestion(question, lesson, pkg);
      }
      return;
    }

    if (action === "resume-lesson-flow") {
      voice.resume();
      setTeacherSession({
        mode: "narrating",
        isInterrupted: false,
        teacherMood: "speaking",
        resumeBridgeText: "",
      });
      return;
    }

    if (action === "replay-voice") {
      if (!voice.supported) {
        setState({
          ...state,
          voiceStatus: "unavailable",
          voiceBackend: "browser",
        });
        return;
      }
      setState({
        ...state,
        voiceLineIndex: -1,
        voiceStatus: "idle",
        voiceBackend: voice.backend,
        voiceError: "",
      });
      void voice.replay(pkg.narrationTimeline, lesson.id);
      return;
    }

    if (action === "set-board-template") {
      updateState((current) =>
        setBoardTemplateOverride(current, actionTarget.dataset.templateKey || ""),
      );
      return;
    }

    if (action === "reset-board") {
      setState({
        ...state,
        selectedCells: [],
      });
      return;
    }

    if (action === "submit-board") {
      voice.cancel();
      const boardConfig = resolveInteractionTemplate(lesson, state.boardTemplateOverride);
      updateState((current) =>
        advanceFlow(current, {
          type: "enter-quiz",
          boardSolved: isInteractionSolved(state, boardConfig.interaction),
        }),
      );
      return;
    }

    if (action === "enter-quiz") {
      const boardConfig = resolveInteractionTemplate(lesson, state.boardTemplateOverride);
      const boardSolved = isInteractionSolved(state, boardConfig.interaction);
      voice.cancel();
      updateState((current) =>
        advanceFlow(current, {
          type: "enter-quiz",
          boardSolved,
        }),
      );
      return;
    }

    if (action === "submit-quiz") {
      const quizChain = pkg.quizChain.length > 0 ? pkg.quizChain : [pkg.quiz];
      const quizStepIndex = Math.min(state.quizStepIndex, quizChain.length - 1);
      const activeQuiz = quizChain[quizStepIndex];
      const hasMoreQuizQuestions = quizStepIndex < quizChain.length - 1;
      let result;

      if (activeQuiz.type === "choice") {
        result = evaluateQuizSelection(activeQuiz, state.selectedQuizIndex);
      } else if (activeQuiz.type === "fill-blank") {
        result = evaluateFillBlank(activeQuiz, state.blankAnswers);
      } else if (activeQuiz.type === "connection") {
        result = evaluateConnection(activeQuiz, state.connections);
      } else {
        result = evaluateQuizSelection(activeQuiz, state.selectedQuizIndex);
      }
      voice.cancel();

      const nextState = advanceFlow(
        advanceFlow(state, {
          type: "submit-quiz",
          correct: result.correct,
          result,
          hasMoreQuizQuestions,
        }),
        {
          type: "set-guide-questions",
          guideQuestions: result.correct ? [] : selectGuideQuestions(
            lesson.questionBank,
            3,
            [activeQuiz.id],
          ),
        },
      );
      setState(nextState);
      return;
    }

    if (action === "submit-guide") {
      const guideQuestions = state.guideQuestions;
      const guideStepIndex = state.correctionStepIndex;
      const activeGuide = guideQuestions[guideStepIndex];
      if (!activeGuide) return;

      const result = evaluateQuizSelection(activeGuide, state.selectedQuizIndex);
      setState(advanceFlow(state, { type: "submit-guide", result }));
      return;
    }

    if (action === "next-guide") {
      const guideQuestions = state.guideQuestions;
      const guideStepIndex = state.correctionStepIndex;
      const isLastGuide = guideStepIndex >= guideQuestions.length - 1;

      if (isLastGuide) {
        updateState((current) =>
          advanceFlow(current, {
            type: "submit-guide",
            result: { correct: true },
          }),
        );
      } else {
        setState(advanceFlow(state, { type: "submit-guide", result: { correct: true } }));
      }
      return;
    }

    if (action === "next-quiz-question") {
      const quizChain = pkg.quizChain.length > 0 ? pkg.quizChain : [pkg.quiz];
      updateState((current) =>
        advanceFlow(current, {
          type: "next-quiz-question",
          quizLength: quizChain.length,
        }),
      );
      return;
    }

    if (action === "retry-quiz") {
      updateState((current) =>
        advanceFlow(current, {
          type: "retry-quiz",
        }),
      );
      return;
    }

    if (action === "next-lesson") {
      const hasNextLesson = state.lessonIndex < getLessonCountProxy() - 1;
      voice.cancel();
      if (!hasNextLesson) {
        saveProgress(state.lessonIndex, lesson.id, state.completedLessons);
      }
      updateState((current) =>
        advanceFlow(current, {
          type: "next-lesson",
          hasNextLesson,
        }),
      );
      return;
    }

    if (action === "restart") {
      voice.cancel();
      updateState((current) =>
        advanceFlow(current, {
          type: "restart",
        }),
      );
      return;
    }

    if (action === "back-to-home") {
      // Phase 5: 返回首页时先停旧音频
      stopLessonAudioPlayback();
      updateState((current) => createClassroomState());
      return;
    }

    if (action === "next-lesson") {
      // Phase 5: 下一课时先停旧音频
      stopLessonAudioPlayback();
      updateState((current) =>
        advanceFlow(current, { type: "next-lesson" })
      );
      return;
    }

    if (action === "jump-slide") {
      const slideIndex = Number(actionTarget.dataset.slideIndex || 0);
      if (state.phase !== "idle") {
        if (voice.isSpeaking) {
          voice.pause();
        }
        setState({
          ...state,
          slideIndex,
        });
      }
    }

    if (action === "jump-to-point") {
      const lessonIndex = Number(actionTarget.dataset.lessonIndex || 0);
      const unitId = actionTarget.dataset.unitId;
      const pointId = actionTarget.dataset.pointId;
      updateState((current) =>
        advanceFlow(current, {
          type: "start-from-lesson",
          lessonIndex,
          warningJump: false,
        }),
      );
      return;
    }

    if (action === "jump-to-lesson") {
      const lessonIndex = Number(actionTarget.dataset.lessonIndex || 0);
      const unitId = actionTarget.dataset.unitId;
      const pointId = actionTarget.dataset.pointId;
      const pointTitle = actionTarget.querySelector(".kg-point__title")?.textContent || "";

      // Store selection in state
      setState({
        ...state,
        selectedUnitId: unitId,
        selectedPointId: pointId,
        selectedLessonIndex: lessonIndex,
        selectedLearnMode: null,
      });

      // Show mode selector
      const modeSelector = document.getElementById("mode-selector");
      const pointNameEl = document.getElementById("selected-point-name");
      const startBtn = document.getElementById("start-learning-btn");
      if (modeSelector && pointNameEl && startBtn) {
        pointNameEl.textContent = pointTitle;
        startBtn.disabled = true;
        modeSelector.style.display = "flex";
        // Clear selected mode
        document.querySelectorAll(".mode-btn").forEach((btn) => btn.classList.remove("is-selected"));
      }
      return;
    }

    if (action === "select-learn-mode") {
      const mode = actionTarget.dataset.mode;
      state.learnMode = mode;

      // Update button UI
      document.querySelectorAll(".mode-btn").forEach((btn) => btn.classList.remove("is-selected"));
      actionTarget.classList.add("is-selected");

      // Enable start button
      const startBtn = document.getElementById("start-learning-btn");
      if (startBtn) {
        startBtn.disabled = false;
      }
      return;
    }

    if (action === "cancel-mode-select") {
      const modeSelector = document.getElementById("mode-selector");
      if (modeSelector) {
        modeSelector.style.display = "none";
      }
      setState({
        ...state,
        selectedUnitId: null,
        selectedPointId: null,
        selectedLessonIndex: null,
        selectedLearnMode: null,
      });
      return;
    }

    if (action === "start-learning") {
      // Get lessonIndex from stored selection, fallback to current lessonIndex
      const lessonIndex = state.selectedLessonIndex ?? state.lessonIndex;
      const learnMode = state.learnMode || "full";

      // Hide mode selector
      const modeSelector = document.getElementById("mode-selector");
      if (modeSelector) {
        modeSelector.style.display = "none";
      }

      // If quiz-only mode, skip to quiz
      if (learnMode === "quiz-only") {
        updateState((current) =>
          advanceFlow(current, {
            type: "skip-to-quiz",
            lessonIndex,
          }),
        );
      } else {
        updateState((current) =>
          advanceFlow(current, {
            type: "start-from-lesson",
            lessonIndex,
            learnMode,
          }),
        );
      }
      return;
    }

    if (action === "toggle-unit") {
      const unitEl = actionTarget.closest(".kg-unit");
      if (unitEl) {
        const pointsEl = unitEl.querySelector(".kg-unit__points");
        const toggleEl = unitEl.querySelector(".kg-unit__toggle");
        if (pointsEl && toggleEl) {
          const isHidden = pointsEl.style.display === "none";
          pointsEl.style.display = isHidden ? "" : "none";
          toggleEl.textContent = isHidden ? "▼" : "▶";
        }
      }
      return;
    }

    if (action === "skip-ai") {
      voice.cancel();
      updateState((current) =>
        advanceFlow(current, { type: "open-explanation" })
      );
      return;
    }

    if (action === "continue-ai") {
      const lesson = getCurrentLesson();
      const pkg = buildLessonPackage(lesson);
      if (voice.supported) {
        void voice.replay(pkg.narrationTimeline, lesson.id);
      } else {
        setState({
          ...state,
          voiceStatus: "unavailable",
          voiceBackend: "browser",
          phase: "interacting",
        });
      }
      return;
    }
  }

  // Handle new interaction types
    const connectionItem = target.closest("[data-action='select-connection-source']");
    if (connectionItem instanceof HTMLElement && (state.phase === "interacting" || state.phase === "quizzing")) {
      const itemIndex = Number(connectionItem.dataset.itemIndex);
      const currentSource = state.connectionSource;
      if (currentSource === null) {
        setState({ ...state, connectionSource: itemIndex });
      } else if (currentSource !== itemIndex) {
        const newConnections = toggleConnection(state.connections || [], currentSource, itemIndex);
        setState({ ...state, connectionSource: null, connections: newConnections });
      } else {
        setState({ ...state, connectionSource: null });
      }
      return;
    }

    const dragItem = target.closest("[data-action='pick-up-item']");
    if (dragItem instanceof HTMLElement && state.phase === "interacting") {
      const itemIndex = Number(dragItem.dataset.itemIndex);
      setState({ ...state, draggedItem: itemIndex });
      return;
    }

    const dropZone = target.closest("[data-action='drop-on-zone']");
    if (dropZone instanceof HTMLElement && state.phase === "interacting" && state.draggedItem !== null) {
      const zoneIndex = Number(dropZone.dataset.zoneIndex);
      const newPlacements = { ...state.placements, [state.draggedItem]: zoneIndex };
      setState({ ...state, draggedItem: null, placements: newPlacements });
      return;
    }

    const sortBtn = target.closest("[data-action='move-sort-item']");
    if (sortBtn instanceof HTMLElement && state.phase === "interacting") {
      const fromIndex = Number(sortBtn.dataset.from);
      const toIndex = Number(sortBtn.dataset.to);
      if (toIndex >= 0 && toIndex < (state.currentOrder?.length || 0)) {
        const newOrder = moveSortItem(state.currentOrder, fromIndex, toIndex);
        setState({ ...state, currentOrder: newOrder });
      }
      return;
    }

    const fillBlankInput = target.closest("[data-action='fill-blank-input']");
    if (fillBlankInput instanceof HTMLElement && state.phase === "interacting") {
      const inputIndex = Number(fillBlankInput.dataset.index);
      const newValue = fillBlankInput.value;
      const newBlankAnswers = [...(state.blankAnswers || [])];
      newBlankAnswers[inputIndex] = newValue;
      setState({ ...state, blankAnswers: newBlankAnswers });
      return;
    }

    const fillBlankQuizInput = target.closest("[data-action='fill-blank-quiz-input']");
    if (fillBlankQuizInput instanceof HTMLElement && state.phase === "quizzing") {
      const inputIndex = Number(fillBlankQuizInput.dataset.index);
      const newValue = fillBlankQuizInput.value;
      const newBlankAnswers = [...(state.blankAnswers || [])];
      newBlankAnswers[inputIndex] = newValue;
      setState({ ...state, blankAnswers: newBlankAnswers });
      return;
    }

    const curriculumBtn = target.closest("[data-action='select-curriculum']");
    if (curriculumBtn instanceof HTMLElement) {
      const key = curriculumBtn.dataset.curriculumKey;
      if (key && isCurriculumAvailable(key) && key !== currentCurriculumKey) {
        loadCurriculum(key).then(() => render());
      }
      return;
    }

  const cellTarget = target.closest("[data-cell-index]");
  if (cellTarget instanceof HTMLElement && state.phase === "interacting") {
    const cellIndex = Number(cellTarget.dataset.cellIndex);
    setState({
      ...state,
      selectedCells: toggleCellSelection(state.selectedCells, cellIndex),
    });
    return;
  }

  const answerTarget = target.closest("[data-answer-index], [data-option-index]");
  if (answerTarget instanceof HTMLElement && (state.phase === "quizzing" || state.phase === "correcting") && !state.lastQuizResult?.correct) {
    const answerIndex = Number(answerTarget.dataset.answerIndex ?? answerTarget.dataset.optionIndex);
    setState({
      ...state,
      selectedQuizIndex: answerIndex,
    });
  }
}

if (root) {
  root.addEventListener("click", handleClick);

  root.addEventListener("input", (e) => {
    const target = e.target;
    if (
      target instanceof HTMLInputElement &&
      (target.dataset.action === "fill-blank-input" || target.dataset.action === "fill-blank-quiz-input")
    ) {
      const isInteractInput = target.dataset.action === "fill-blank-input" && state.phase === "interacting";
      const isQuizInput = target.dataset.action === "fill-blank-quiz-input" && state.phase === "quizzing";
      if (isInteractInput || isQuizInput) {
        const inputIndex = Number(target.dataset.index);
        const newValue = target.value;
        const newBlankAnswers = [...(state.blankAnswers || [])];
        newBlankAnswers[inputIndex] = newValue;
        setState({ ...state, blankAnswers: newBlankAnswers });
      }
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    voice.destroy();
  });
}

// ===== Teacher session helpers =====

function beginTeacherSession(lesson, pkg) {
  setTeacherSession({
    status: "loading",
    mode: "narrating",
    isInterrupted: false,
    teacherMood: "speaking",
    error: "",
  });

  void startTeacherSession(buildTeacherSessionStartPayload(lesson, pkg, state))
    .then((result) => {
      if (!result) {
        setTeacherSession({
          status: "error",
          mode: "idle",
          teacherMood: "idle",
          error: "No response from server",
        });
        return;
      }
      setTeacherSession({
        sessionId: result.sessionId,
        status: "ready",
        mode: "narrating",
        isInterrupted: false,
        messages: [{ role: "teacher", text: result.openingNarration }],
        suggestedPrompts: result.suggestedPrompts || [],
        resumeTargetSlide: result.resumeAnchor?.slideIndex || state.slideIndex,
        teacherMood: result.avatarState || "speaking",
        error: "",
      });
      void playTeacherSpeech(result.openingNarration);
    })
    .catch((error) => {
      setTeacherSession({
        status: "error",
        mode: "idle",
        teacherMood: "idle",
        error: error.message,
      });
    });
}

async function submitTeacherQuestion(question, lesson, pkg) {
  const session = getTeacherSession();
  setTeacherSession({
    status: "loading",
    mode: "answering",
    teacherMood: "thinking",
    error: "",
    messages: [...session.messages, { role: "student", text: question }],
  });

  try {
    const result = await askTeacher({
      sessionId: session.sessionId,
      lessonContext: buildTeacherSessionStartPayload(lesson, pkg, state),
      question,
      messages: session.messages,
      resumeAnchor: { slideIndex: state.slideIndex },
    });

    setTeacherSession({
      status: "ready",
      mode: "resume-ready",
      isInterrupted: true,
      pendingQuestion: "",
      teacherMood: result.avatarState || "happy-feedback",
      messages: [
        ...getTeacherSession().messages,
        { role: "teacher", text: result.answer },
      ],
      resumeBridgeText: result.resumeBridgeText,
    });
    void playTeacherSpeech(result.answer);
  } catch (error) {
    setTeacherSession({
      status: "error",
      mode: "asking",
      teacherMood: "idle",
      error: error.message,
    });
  }
}

function getTeacherSession() {
  return state.teacherSession || createClassroomState().teacherSession;
}

function setTeacherSession(patch) {
  setState({
    ...state,
    teacherSession: {
      ...getTeacherSession(),
      ...patch,
    },
  });
}

function renderTeacherMessages(session, { newestFirst = false } = {}) {
  const messages = newestFirst ? [...session.messages].reverse() : session.messages;
  return `
    <div class="teacher-session__dialog">
      ${messages.map((message) => `
    <div class="teacher-bubble teacher-bubble--${message.role}">
      ${message.text}
    </div>
  `).join("")}
    </div>
  `;
}

function renderTeacherQuestionForm(session) {
  if (session.mode !== "asking") return "";
  return `
    <form class="teacher-session__question-form" data-action="submit-teacher-question">
      <textarea name="teacherQuestion" placeholder="把你的问题告诉老师">${session.pendingQuestion || ""}</textarea>
      <button class="primary-button" type="submit">发送问题</button>
    </form>
  `;
}

function getTeacherModeHint(session) {
  switch (session.mode) {
    case "interrupted":
      return "老师正在等你的选择，可以继续听，也可以马上提问。";
    case "asking":
      return "把你卡住的地方直接问出来，老师会先回答，再带你回到这一页。";
    case "answering":
      return "老师正在整理答案，很快就会把你带回主线。";
    case "resume-ready":
      return "这一轮答疑已经结束，先收住问题，再回到这页的关键句。";
    case "narrating":
      return "老师正贴着这页内容讲解，你可以随时打断追问。";
    default:
      return "";
  }
}

function renderTeacherSuggestedPrompts(session) {
  if (!Array.isArray(session.suggestedPrompts) || session.suggestedPrompts.length === 0) {
    return "";
  }

  return `
    <div class="teacher-session__prompt-row">
      <span class="teacher-session__prompt-label">你可以直接问</span>
      <div class="teacher-session__prompt-list">
        ${session.suggestedPrompts.map((prompt) => `
          <button
            class="teacher-session__prompt-chip"
            type="button"
            data-action="ask-teacher-prompt"
            data-prompt="${prompt}"
          >${prompt}</button>
        `).join("")}
      </div>
    </div>
  `;
}

function canSpeakTeacherTextInBrowser() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof globalThis.SpeechSynthesisUtterance === "function"
  );
}

export async function playTeacherSpeech(text, { exclusiveLessonPlayback = false } = {}) {
  if (!text || typeof fetch !== "function") {
    return false;
  }

  // Phase 4: 若是课堂slide讲解fallback，则接入同一token体系
  if (exclusiveLessonPlayback) {
    stopLessonAudioPlayback();
  }
  const playbackToken = exclusiveLessonPlayback ? claimLessonPlaybackToken() : 0;

  try {
    const response = await fetch("/api/tts/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.audioUrl && typeof globalThis.Audio === "function") {
      const audio = new Audio(data.audioUrl);
      if (exclusiveLessonPlayback) {
        activePreparedAudio = audio;
      }
      await audio.play();
      // 仅当前token有效时才允许继续播放（仅在exclusiveLessonPlayback模式下生效）
      if (exclusiveLessonPlayback && !isLessonPlaybackTokenCurrent(playbackToken)) {
        audio.pause();
        audio.src = "";
        if (activePreparedAudio === audio) {
          activePreparedAudio = null;
        }
        return true; // 静音完成，不算失败
      }
      return true;
    }
  } catch {
    // Fall through to browser speech.
  }

  if (!canSpeakTeacherTextInBrowser()) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-CN";
    window.speechSynthesis.speak(utterance);
    // 注意：浏览器speechSynthesis无法真正取消，这里仅作记录
    return true;
  } catch {
    return false;
  }
}

function renderTeacherAvatar(session) {
  const mood = session.teacherMood || "idle";
  return `
    <button class="teacher-avatar teacher-avatar--${mood}" type="button" data-action="interrupt-teacher" aria-label="打断老师">
      <span class="teacher-avatar__halo"></span>
      <div class="teacher-avatar__head">
        <span class="teacher-avatar__shadow"></span>
        <span
          class="teacher-avatar__portrait teacher-avatar__portrait--${mood}"
          style="background-image: url('/assets/teacher-agent-reference-sheet.png');"
          aria-hidden="true"
        ></span>
        <span class="teacher-avatar__frame"></span>
        <span class="teacher-avatar__highlight"></span>
      </div>
    </button>
  `;
}

function renderTeacherSessionBlock(session) {
  const lastMessage = session.messages[session.messages.length - 1];
  const isResumeReady = session.mode === "resume-ready";
  const shouldRenderFullTranscript = Boolean(session.showFullTranscript);
  const shouldRenderDialog = session.mode === "asking" || isResumeReady || shouldRenderFullTranscript;
  const modeHint = getTeacherModeHint(session);

  return `
    <section class="teacher-session teacher-session--${session.mode}">
      ${renderTeacherAvatar(session)}
      <div class="teacher-session__body">
        ${modeHint ? `<p class="teacher-session__mode-hint">${modeHint}</p>` : ""}
        ${shouldRenderDialog ? renderTeacherMessages(session, { newestFirst: shouldRenderFullTranscript }) : ""}
        ${lastMessage && !shouldRenderDialog ? `<p class="teacher-session__message">${lastMessage.text}</p>` : ""}
        ${session.isInterrupted && !isResumeReady ? `
          <div class="teacher-session__actions">
            <button class="secondary-button" type="button" data-action="resume-teacher">继续听</button>
            <button class="primary-button" type="button" data-action="show-teacher-question">我要提问</button>
          </div>
        ` : ""}
        ${isResumeReady ? `
          <div class="teacher-session__actions">
            <button class="primary-button" type="button" data-action="resume-lesson-flow">继续主线讲解</button>
          </div>
          ${session.resumeBridgeText ? `<p class="teacher-session__bridge">${session.resumeBridgeText}</p>` : ""}
        ` : ""}
        ${session.mode === "asking" ? renderTeacherQuestionForm(session) : ""}
        ${renderTeacherSuggestedPrompts(session)}
        ${session.mode !== "asking" && !isResumeReady && !session.isInterrupted ? `
          <button class="secondary-button" type="button" data-action="interrupt-teacher">打断</button>
        ` : ""}
      </div>
    </section>
  `;
}

// ===== Test export =====

export function renderAppForTest(overrides = {}) {
  const baseState = createClassroomState();
  const testState = {
    ...baseState,
    ...overrides,
    teacherSession: {
      ...baseState.teacherSession,
      ...(overrides.teacherSession || {}),
    },
    teacherPrep: {
      ...baseState.teacherPrep,
      ...(overrides.teacherPrep || {}),
    },
  };

  // Return rendered HTML for a given state (without touching DOM)
  if (testState.phase === "idle") {
    return "<div class=\"home-screen\">...</div>";
  }
  const previousState = state;
  state = testState;
  try {
    const lesson = lessons[0];
    const pkg = buildLessonPackage(lesson);
    return renderCurrentPhase(lesson, pkg);
  } finally {
    state = previousState;
  }
}

export async function runActionForTest(action) {
  // Initialize currentLessons if not set (for test environment)
  if (currentLessons.length === 0) {
    currentLessons = lessons;
  }

  if (action === "open-explanation") {
    const lesson = getCurrentLesson();
    const pkg = buildLessonPackage(lesson);
    await beginPreparedExplanation(lesson, pkg, { directState: true });
    return;
  }

  throw new Error(`Unknown action: ${action}`);
}

export function getStateForTest() {
  return state;
}

async function pollTeacherPrepUntilReady(jobId, { directState = true } = {}) {
  const startTime = Date.now();
  const POLL_TIMEOUT_MS = 30000; // 30 second timeout
  const POLL_INTERVAL_MS = 300;

  while (true) {
    const status = await getTeacherLessonPrepStatus(jobId);
    const nextState = {
      ...state,
      teacherPrep: {
        status: status.status,
        percent: status.percent,
        phaseLabel: status.phaseLabel,
        currentSlide: status.currentSlide || 0,
        targetSlideCount: status.targetSlideCount || 0,
        jobId,
        error: status.error || "",
      },
      teacherLessonPackage: status.package || null,
    };
    if (directState) {
      state = nextState;
    } else {
      setState(nextState);
    }

    if (status.status === "ready" && status.percent === 100) {
      return;
    }

    if (status.status === "error") {
      return;
    }

    if (Date.now() - startTime > POLL_TIMEOUT_MS) {
      const timeoutState = {
        ...state,
        teacherPrep: { ...state.teacherPrep, status: "error", error: "Prep timed out after 30s" },
      };
      if (directState) {
        state = timeoutState;
      } else {
        setState(timeoutState);
      }
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

// Only run in browser (skip when imported in Node test context)
if (typeof window !== "undefined" && root) {
  render();
  bootstrapCurriculum();
  void warmNarrationLibrary();
}
