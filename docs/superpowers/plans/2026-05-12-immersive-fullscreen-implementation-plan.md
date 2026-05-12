# 全屏沉浸式界面实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现全屏沉浸式学习界面，每个阶段独占全屏，像翻书一样切换

**Architecture:**
- 重构 `render()` 函数，根据 phase 显示对应的全屏组件
- 新增 `renderPhaseProgressDots()` 显示顶部进度指示器
- 新增各阶段全屏渲染函数：`renderAISpeakingPhase()`, `renderSlidePhase()`, `renderInteractPhase()`, `renderQuizPhase()`
- 保持现有状态机逻辑不变，只修改渲染层

**Tech Stack:** Vanilla JS, CSS Variables, CSS Animations

---

## 文件改动清单

| 文件 | 改动内容 |
|------|---------|
| `src/main.js` | 重构 render()，新增全屏阶段渲染函数 |
| `src/styles/global.css` | 添加全屏布局、进度指示器、过渡动画样式 |

---

## 任务分解

### Task 1: 添加进度指示器 CSS 样式

**Files:**
- Modify: `src/styles/global.css`

- [ ] **Step 1: 添加进度指示器和全屏基础样式**

在 `global.css` 末尾添加：

```css
/* ========== 全屏沉浸式布局 ========== */

.phase-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 60px 24px 24px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 进度指示器 */
.phase-progress {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 100;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 20px;
  box-shadow: 0 2px 12px rgba(61, 44, 30, 0.1);
}

.phase-progress__dot {
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background: var(--border);
  transition: all 0.3s ease;
}

.phase-progress__dot--active {
  width: 24px;
  background: var(--accent);
}

.phase-progress__dot--completed {
  background: var(--success);
}

/* 全屏内容区 */
.phase-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  max-width: 600px;
  margin: 0 auto;
  width: 100%;
}

/* 操作按钮区 */
.phase-actions {
  display: flex;
  gap: 12px;
  padding: 24px 0;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
}

.phase-actions .btn {
  flex: 1;
  padding: 14px 20px;
  border-radius: 14px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.2s ease;
}

.phase-actions .btn--primary {
  background: var(--accent);
  color: white;
  box-shadow: 0 4px 16px rgba(255, 140, 90, 0.3);
}

.phase-actions .btn--primary:hover {
  background: #FF6B3D;
  transform: translateY(-2px);
}

.phase-actions .btn--secondary {
  background: var(--bg-elevated);
  color: var(--text);
  border: 1px solid var(--border);
}

.phase-actions .btn--secondary:hover {
  background: var(--panel-soft);
}
```

- [ ] **Step 2: 运行语法检查**

Run: `node --check src/styles/global.css`
Expected: 无错误

- [ ] **Step 3: 提交**

```bash
git add src/styles/global.css
git commit -m "feat: add fullscreen immersive layout styles"
```

---

### Task 2: 重构 render() 函数实现阶段分离

**Files:**
- Modify: `src/main.js:854-866`

- [ ] **Step 1: 读取当前 render() 函数位置**

查看 `src/main.js` 第 854 行附近的 `render()` 函数

- [ ] **Step 2: 替换 render() 函数**

将现有的 `render()` 函数替换为：

```javascript
function render() {
  const lesson = getCurrentLesson();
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
      return renderHero(lesson);
    case "introducing":
    case "explaining":
      return renderAISpeakingPhase(lesson, pkg);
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
```

- [ ] **Step 3: 运行测试验证**

Run: `node --check src/main.js`
Expected: 无语法错误

- [ ] **Step 4: 提交**

```bash
git add src/main.js
git commit -m "feat: refactor render() for phase-based fullscreen display"
```

---

### Task 3: 实现 AI 讲解全屏渲染

**Files:**
- Modify: `src/main.js` (在 `renderAISpeakingPhase` 函数)

- [ ] **Step 1: 实现 renderAISpeakingPhase 函数**

在 `renderCurrentPhase` 函数后添加：

```javascript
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
```

- [ ] **Step 2: 添加 AI 讲解阶段 CSS**

在 `global.css` 添加：

```css
/* ========== AI 讲解阶段 ========== */

.phase-container--ai {
  background: linear-gradient(135deg, var(--panel) 0%, var(--bg) 100%);
  text-align: center;
}

.ai-avatar {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, var(--accent) 0%, #FF6B3D 100%);
  border-radius: 50%;
  margin: 0 auto 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 30px rgba(255, 140, 90, 0.3);
  position: relative;
}

.ai-avatar--speaking {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.ai-avatar__icon {
  font-size: 2.5rem;
}

.ai-wave {
  position: absolute;
  bottom: -10px;
  display: flex;
  gap: 3px;
  height: 16px;
  align-items: flex-end;
}

.ai-wave__bar {
  width: 3px;
  background: white;
  border-radius: 2px;
  animation: wave 1s ease-in-out infinite;
}

.ai-wave__bar:nth-child(2) { animation-delay: 0.1s; }
.ai-wave__bar:nth-child(3) { animation-delay: 0.2s; }
.ai-wave__bar:nth-child(4) { animation-delay: 0.3s; }
.ai-wave__bar:nth-child(5) { animation-delay: 0.4s; }

@keyframes wave {
  0%, 100% { height: 6px; }
  50% { height: 16px; }
}

.ai-title {
  font-family: "Noto Serif SC", serif;
  font-size: 2rem;
  margin-bottom: 20px;
  color: var(--text);
}

.ai-text {
  font-size: 1.1rem;
  color: var(--muted);
  line-height: 1.9;
  max-width: 400px;
  margin: 0 auto 20px;
}

.ai-note {
  font-size: 0.9rem;
  color: var(--muted);
  background: var(--panel);
  padding: 12px 20px;
  border-radius: 12px;
  display: inline-block;
}
```

- [ ] **Step 3: 添加 skip-ai 和 continue-ai 事件处理**

在 `handleClick` 函数中添加：

```javascript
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
```

- [ ] **Step 4: 测试验证**

Run: `node --check src/main.js && node --check src/styles/global.css`
Expected: 无错误

- [ ] **Step 5: 提交**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: implement AI speaking fullscreen phase"
```

---

### Task 4: 实现幻灯片全屏渲染

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: 实现 renderSlidePhase 函数**

添加 `renderSlidePhase` 函数：

```javascript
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

  return `
    <div class="phase-container phase-container--slides">
      <div class="phase-content">
        <div class="slide-header">
          <span class="slide-num">${state.slideIndex + 1} / ${pkg.slides.length}</span>
          <span class="slide-type">${typeLabels[currentSlide.type] || ""}</span>
        </div>

        <h2 class="slide-title">${currentSlide.title}</h2>

        <div class="slide-body">
          <p>${currentSlide.body}</p>
        </div>

        ${currentSlide.note ? `
          <div class="slide-note">📝 ${currentSlide.note}</div>
        ` : ""}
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
```

- [ ] **Step 2: 添加幻灯片阶段 CSS**

```css
/* ========== 幻灯片阶段 ========== */

.phase-container--slides {
  background: linear-gradient(180deg, var(--bg) 0%, var(--panel) 100%);
}

.slide-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  width: 100%;
  max-width: 500px;
}

.slide-num {
  font-size: 0.9rem;
  color: var(--muted);
}

.slide-type {
  font-size: 0.75rem;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  padding: 4px 12px;
  background: var(--accent-soft);
  border-radius: 12px;
}

.slide-title {
  font-family: "Noto Serif SC", serif;
  font-size: 1.8rem;
  margin-bottom: 24px;
  color: var(--text);
  text-align: center;
}

.slide-body {
  background: var(--bg-elevated);
  border-radius: 20px;
  padding: 28px;
  margin-bottom: 20px;
  border: 1px solid var(--border);
  box-shadow: 0 4px 20px rgba(61, 44, 30, 0.06);
  width: 100%;
  max-width: 500px;
}

.slide-body p {
  font-size: 1.1rem;
  line-height: 1.8;
  color: var(--text);
  text-align: center;
}

.slide-note {
  font-size: 0.9rem;
  color: var(--muted);
  font-style: italic;
}

.slide-nav {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 20px 0;
}

.slide-nav__btn {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--text);
}

.slide-nav__btn:hover:not(:disabled) {
  background: var(--panel-soft);
  transform: scale(1.05);
}

.slide-nav__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.slide-nav__btn--primary {
  background: var(--accent);
  color: white;
  border: none;
}

.slide-nav__btn--primary:hover {
  background: #FF6B3D;
}
```

- [ ] **Step 3: 添加 slide 导航事件处理**

在 `handleClick` 中已有 `next-slide` 和 `prev-slide`，检查是否需要修改

- [ ] **Step 4: 测试验证**

Run: `node --check src/main.js`
Expected: 无错误

- [ ] **Step 5: 提交**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: implement slide fullscreen phase"
```

---

### Task 5: 实现交互练习全屏渲染

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: 实现 renderInteractPhase 函数**

```javascript
function renderInteractPhase(lesson, pkg) {
  const interaction = lesson.interaction;
  const cellCount = interaction.rows * interaction.columns;
  const selectedCells = state.selectedCells || [];

  return `
    <div class="phase-container phase-container--interact">
      <div class="phase-content">
        <div class="interact-header">
          <span class="interact-label">交互练习</span>
          <h2 class="interact-title">${interaction.conceptAction.split("。")[0]}</h2>
          <p class="interact-prompt">${interaction.prompt}</p>
        </div>

        <div class="interact-board">
          <div class="board-container">
            <div class="board-cells" style="grid-template-columns: repeat(${interaction.columns}, 1fr);">
              ${Array.from({ length: cellCount }, (_, i) => `
                <div
                  class="board-cell ${selectedCells.includes(i) ? "board-cell--selected" : ""}"
                  data-action="toggle-cell"
                  data-cell-index="${i}"
                ></div>
              `).join("")}
            </div>
            <p class="board-label">${interaction.label}</p>
          </div>

          ${interaction.hint ? `
            <div class="interact-hint">
              💡 ${interaction.hint}
            </div>
          ` : ""}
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
```

- [ ] **Step 2: 添加交互练习阶段 CSS**

```css
/* ========== 交互练习阶段 ========== */

.phase-container--interact {
  background: linear-gradient(135deg, #F0FFF4 0%, var(--bg) 100%);
}

.interact-header {
  text-align: center;
  margin-bottom: 24px;
  width: 100%;
  max-width: 500px;
}

.interact-label {
  font-size: 0.75rem;
  color: var(--success);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  display: block;
  margin-bottom: 8px;
}

.interact-title {
  font-family: "Noto Serif SC", serif;
  font-size: 1.4rem;
  margin-bottom: 8px;
  color: var(--text);
}

.interact-prompt {
  font-size: 0.95rem;
  color: var(--muted);
}

.board-container {
  background: var(--bg-elevated);
  border-radius: 20px;
  padding: 20px;
  margin-bottom: 16px;
  border: 1px solid var(--border);
  width: 100%;
  max-width: 400px;
}

.board-cells {
  display: grid;
  gap: 8px;
  margin-bottom: 16px;
}

.board-cell {
  aspect-ratio: 1;
  background: var(--panel-soft);
  border-radius: 10px;
  border: 2px solid var(--border);
  cursor: pointer;
  transition: all 0.2s ease;
}

.board-cell:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.board-cell--selected {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.board-cell--correct {
  background: #E8F5E9;
  border-color: var(--success);
}

.board-cell--wrong {
  background: #FFEBEE;
  border-color: var(--danger);
}

.board-label {
  text-align: center;
  font-size: 0.9rem;
  color: var(--muted);
}

.interact-hint {
  background: #FFF9E6;
  border-radius: 12px;
  padding: 14px 18px;
  font-size: 0.9rem;
  color: #8B6914;
  max-width: 400px;
  margin: 0 auto;
}
```

- [ ] **Step 3: 添加 toggle-cell 和 reset-board 事件处理**

在 `handleClick` 中已有相关逻辑，检查是否需要修改

- [ ] **Step 4: 测试验证**

Run: `node --check src/main.js`
Expected: 无错误

- [ ] **Step 5: 提交**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: implement interact fullscreen phase"
```

---

### Task 6: 实现测验全屏渲染

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: 实现 renderQuizPhase 函数**

```javascript
function renderQuizPhase(lesson, pkg) {
  const quizChain = pkg.quizChain.length > 0 ? pkg.quizChain : [pkg.quiz];
  const quizStepIndex = Math.min(state.quizStepIndex, quizChain.length - 1);
  const activeQuiz = quizChain[quizStepIndex];
  const difficultyLabels = ["", "⭐ 概念识别", "⭐⭐ 直接套用", "⭐⭐⭐ 轻度变式", "⭐⭐⭐⭐ 多步判断", "⭐⭐⭐⭐⭐ 综合易错"];

  if (!activeQuiz) {
    return renderSummaryPhase(lesson, pkg);
  }

  return `
    <div class="phase-container phase-container--quiz">
      <div class="phase-content">
        <div class="quiz-header">
          <span class="quiz-progress">第 ${quizStepIndex + 1} 题 / 共 ${quizChain.length} 题</span>
          <span class="quiz-difficulty">${difficultyLabels[activeQuiz.difficulty] || ""}</span>
        </div>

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
              ${option}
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
        <button
          class="btn btn--primary"
          data-action="submit-quiz"
          ${state.selectedQuizIndex === null ? "disabled" : ""}
        >
          确认答案
        </button>
      </div>
    </div>
  `;
}
```

- [ ] **Step 2: 添加测验阶段 CSS**

```css
/* ========== 测验阶段 ========== */

.phase-container--quiz {
  background: linear-gradient(135deg, #E8F4FF 0%, var(--bg) 100%);
}

.quiz-header {
  text-align: center;
  margin-bottom: 24px;
  width: 100%;
  max-width: 500px;
}

.quiz-progress {
  font-size: 0.9rem;
  color: var(--muted);
  display: block;
  margin-bottom: 8px;
}

.quiz-difficulty {
  display: inline-block;
  padding: 4px 14px;
  border-radius: 20px;
  font-size: 0.8rem;
  background: var(--accent-soft);
  color: var(--accent);
}

.quiz-question {
  background: var(--bg-elevated);
  border-radius: 20px;
  padding: 28px;
  margin-bottom: 20px;
  border: 1px solid var(--border);
  width: 100%;
  max-width: 500px;
}

.quiz-question p {
  font-size: 1.15rem;
  line-height: 1.7;
  color: var(--text);
  text-align: center;
}

.quiz-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  width: 100%;
  max-width: 500px;
}

.quiz-option {
  padding: 16px;
  border-radius: 14px;
  border: 2px solid var(--border);
  background: var(--bg-elevated);
  text-align: center;
  cursor: pointer;
  font-size: 0.95rem;
  transition: all 0.2s ease;
}

.quiz-option:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.quiz-option--selected {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.quiz-option--correct {
  border-color: var(--success);
  background: #E8F5E9;
}

.quiz-option--wrong {
  border-color: var(--danger);
  background: #FFEBEE;
}

.quiz-feedback {
  margin-top: 20px;
  padding: 16px 20px;
  border-radius: 14px;
  font-size: 0.95rem;
  text-align: center;
  width: 100%;
  max-width: 500px;
}

.quiz-feedback--correct {
  background: #E8F5E9;
  color: var(--success);
}

.quiz-feedback--wrong {
  background: #FFEBEE;
  color: var(--danger);
}

.quiz-explanation {
  margin-top: 8px;
  font-size: 0.85rem;
  opacity: 0.9;
}

.phase-actions .btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

- [ ] **Step 3: 测试验证**

Run: `node --check src/main.js`
Expected: 无错误

- [ ] **Step 4: 提交**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: implement quiz fullscreen phase"
```

---

### Task 7: 实现总结和完成阶段

**Files:**
- Modify: `src/main.js`

- [ ] **Step 1: 实现 renderSummaryPhase 和 renderCompletedPhase 函数**

```javascript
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
```

- [ ] **Step 2: 添加总结和完成阶段 CSS**

```css
/* ========== 总结阶段 ========== */

.phase-container--summary {
  background: linear-gradient(135deg, var(--panel) 0%, var(--bg) 100%);
  text-align: center;
}

.summary-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.summary-title {
  font-family: "Noto Serif SC", serif;
  font-size: 1.8rem;
  margin-bottom: 16px;
  color: var(--text);
}

.summary-text {
  font-size: 1.05rem;
  color: var(--muted);
  line-height: 1.7;
  max-width: 400px;
  margin: 0 auto 24px;
}

.summary-hint {
  background: var(--accent-soft);
  border-radius: 14px;
  padding: 16px 20px;
  font-size: 0.95rem;
  color: var(--text);
  max-width: 400px;
  margin: 0 auto;
}

.summary-hint__label {
  color: var(--accent);
  font-weight: 500;
}

/* ========== 完成阶段 ========== */

.phase-container--completed {
  background: linear-gradient(135deg, #E8F5E9 0%, var(--bg) 100%);
  text-align: center;
}

.completed-icon {
  font-size: 5rem;
  margin-bottom: 24px;
  animation: bounce 1s ease infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.completed-title {
  font-family: "Noto Serif SC", serif;
  font-size: 2.2rem;
  margin-bottom: 16px;
  color: var(--success);
}

.completed-text {
  font-size: 1.1rem;
  color: var(--muted);
  margin-bottom: 24px;
}

.completed-next {
  background: var(--bg-elevated);
  border-radius: 14px;
  padding: 16px 20px;
  font-size: 0.95rem;
  color: var(--text);
  max-width: 400px;
  margin: 0 auto;
  border: 1px solid var(--border);
}

.completed-next__label {
  color: var(--accent);
  font-weight: 500;
}
```

- [ ] **Step 3: 添加 back-to-home 和 next-lesson 事件处理**

在 `handleClick` 中添加：

```javascript
if (action === "back-to-home") {
  updateState((current) => createClassroomState());
  return;
}

if (action === "next-lesson") {
  updateState((current) =>
    advanceFlow(current, { type: "next-lesson" })
  );
  return;
}
```

- [ ] **Step 4: 测试验证**

Run: `node --check src/main.js`
Expected: 无错误

- [ ] **Step 5: 提交**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat: implement summary and completed fullscreen phases"
```

---

### Task 8: 集成测试和修复

**Files:**
- Modify: 相关文件

- [ ] **Step 1: 启动开发服务器进行手动测试**

Run: `npm run dev`
Expected: 服务器启动成功

- [ ] **Step 2: 测试完整流程**

1. 访问 http://localhost:3000
2. 点击「开始学习」
3. 验证 AI 讲解全屏显示
4. 点击「继续」进入幻灯片
5. 验证幻灯片全屏显示
6. 点击「完成」进入交互练习
7. 验证交互练习全屏显示
8. 点击「完成练习」进入测验
9. 验证测验全屏显示
10. 完成测验验证总结页面

- [ ] **Step 3: 修复发现的问题**

根据测试结果修复任何 UI 或交互问题

- [ ] **Step 4: 运行所有测试**

Run: `npm test`
Expected: 所有测试通过

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "test: verify fullscreen immersive flow"
```

---

## 验收标准

- [ ] 进度指示器正确显示当前位置
- [ ] AI 讲解全屏显示，有音频波形动画
- [ ] 幻灯片全屏显示，支持翻页
- [ ] 交互练习全屏显示，即时反馈
- [ ] 测验全屏显示，选项高亮
- [ ] 总结和完成页面全屏显示
- [ ] 跳过讲解功能正常
- [ ] 阶段切换动画流畅
- [ ] 所有测试通过
