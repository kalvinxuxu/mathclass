# 知识图谱导航与课程扩展实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将首页改为可视化知识图谱，支持学生自主选择知识点和学习模式，并扩展五年级上册课程数据至7个单元。

**Architecture:** 
- 数据层：`src/data/mathCourse.js` 扩展单元数据
- 状态层：`src/utils/classroom.js` 增加 learnMode 字段
- 渲染层：`src/main.js` 重构首页为知识图谱视图

**Tech Stack:** Vanilla JS, localStorage, CSS Grid/Flexbox

---

## 文件结构

```
src/
├── data/
│   └── mathCourse.js          # MODIFY: 添加新单元数据
├── utils/
│   ├── classroom.js           # MODIFY: 添加 learnMode 状态
│   └── knowledgeGraph.js      # MODIFY: 适配多单元结构
└── main.js                    # MODIFY: 重构首页知识图谱UI
```

---

## Task 1: 扩展课程数据

**Files:**
- Modify: `src/data/mathCourse.js:55-78` (curriculum.units 数组)
- Modify: `src/data/mathCourse.js:80-395` (lessonPackages 数组)

- [ ] **Step 1: 读取当前 mathCourse.js 数据结构**

Run: 查看 `src/data/mathCourse.js` 第55-78行 curriculum 对象和第80-395行 lessonPackages

- [ ] **Step 2: 添加新单元的课程元数据**

在 `curriculum.units` 数组中添加6个新单元：

```javascript
{
  id: "decimal-multiplication",
  title: "小数乘法",
  sequence: 2,
  overview: "掌握小数乘法的计算方法，理解积的小数位数规律。",
  knowledgePoints: [
    { id: "decimal-times-integer", title: "小数乘整数", sequence: 1, objective: "掌握小数乘整数的计算方法。", lessonPackageId: "decimal-times-integer" },
    { id: "decimal-times-decimal", title: "小数乘小数", sequence: 2, objective: "理解小数乘法的计算法则。", lessonPackageId: "decimal-times-decimal" },
    { id: "decimal-multiplication-property", title: "乘法运算定律", sequence: 3, objective: "理解乘法交换律、结合律在小数乘法中的应用。", lessonPackageId: "decimal-multiplication-property" },
    { id: "decimal-multiplication-application", title: "小数乘法应用", sequence: 4, objective: "能用小数乘法解决实际问题。", lessonPackageId: "decimal-multiplication-application" },
  ],
},
{
  id: "position-and-direction",
  title: "位置与方向",
  sequence: 3,
  overview: "用数对表示位置，用方向和距离描述路线。",
  knowledgePoints: [
    { id: "coordinate-position", title: "用数对表示位置", sequence: 1, objective: "能用数对表示物体的位置。", lessonPackageId: "coordinate-position" },
    { id: "direction-description", title: "用方向和距离描述路线", sequence: 2, objective: "能用方向和距离描述两点间的位置关系。", lessonPackageId: "direction-description" },
    { id: "composite-direction", title: "描述简单的路线图", sequence: 3, objective: "能描述简单的路线图。", lessonPackageId: "composite-direction" },
  ],
},
{
  id: "probability",
  title: "可能性",
  sequence: 4,
  overview: "感受随机事件的不确定性和规律性。",
  knowledgePoints: [
    { id: "probability-concept", title: "可能性的大小", sequence: 1, objective: "理解可能性有大有小。", lessonPackageId: "probability-concept" },
    { id: "probability-expression", title: "用分数表示可能性", sequence: 2, objective: "能用分数表示可能性的大小。", lessonPackageId: "probability-expression" },
  ],
},
{
  id: "simple-equations",
  title: "简易方程",
  sequence: 5,
  overview: "理解方程的意义，会解简单方程。",
  knowledgePoints: [
    { id: "equation-concept", title: "方程的意义", sequence: 1, objective: "理解方程的概念。", lessonPackageId: "equation-concept" },
    { id: "equation-solution", title: "等式的性质", sequence: 2, objective: "理解等式两边同时加上或减去同一个数，等式仍然成立。", lessonPackageId: "equation-solution" },
    { id: "solve-simple-equation", title: "解简单方程", sequence: 3, objective: "会解 ax=b 形式的方程。", lessonPackageId: "solve-simple-equation" },
    { id: "equation-application", title: "方程的应用", sequence: 4, objective: "能用方程解决实际问题。", lessonPackageId: "equation-application" },
  ],
},
{
  id: "area-calculation",
  title: "多边形的面积",
  sequence: 6,
  overview: "推导并掌握平行四边形、三角形、梯形的面积公式。",
  knowledgePoints: [
    { id: "parallelogram-area", title: "平行四边形的面积", sequence: 1, objective: "推导平行四边形的面积公式。", lessonPackageId: "parallelogram-area" },
    { id: "triangle-area", title: "三角形的面积", sequence: 2, objective: "推导三角形的面积公式。", lessonPackageId: "triangle-area" },
    { id: "trapezoid-area", title: "梯形的面积", sequence: 3, objective: "推导梯形的面积公式。", lessonPackageId: "trapezoid-area" },
    { id: "area-application", title: "组合图形的面积", sequence: 4, objective: "能计算组合图形的面积。", lessonPackageId: "area-application" },
  ],
},
{
  id: "mathematical-analysis",
  title: "数学广角",
  sequence: 7,
  overview: "渗透数学思想方法，培养逻辑思维能力。",
  knowledgePoints: [
    { id: "counting-methods", title: "排列组合思想", sequence: 1, objective: "初步了解排列组合的简单应用。", lessonPackageId: "counting-methods" },
    { id: "logical-reasoning", title: "逻辑推理", sequence: 2, objective: "初步培养逻辑推理能力。", lessonPackageId: "logical-reasoning" },
  ],
},
```

- [ ] **Step 3: 添加新单元的 lessonPackage 数据**

为每个新单元添加 lessonPackage（参考现有 fraction-meaning 的结构）：

```javascript
// 小数乘法 - 第一个知识点示例
{
  id: "decimal-times-integer",
  knowledgePointId: "decimal-times-integer",
  title: "小数乘整数",
  focus: "掌握小数乘整数的计算方法。",
  teacherGoal: "帮助学生理解小数乘法的意义。",
  objective: "能正确计算小数乘整数。",
  narration: ["小数乘整数和整数乘法类似。", "先把小数当成整数计算，再确定小数点位置。", "积的小数位数等于被乘数的小数位数。"],
  slides: slides([
    ["思考", "0.5 × 3 等于多少？", "引出小数乘法"],
    ["方法", "把 0.5 扩大10倍变成 5，5 × 3 = 15。", "再缩小10倍得到 1.5。"],
    ["规律", "乘数是小数时，积的小数位数与乘数相同。", "先算整数，再点小数点。"],
  ]),
  interaction: interaction({
    kind: "general-board",
    templateKey: "general-board",
    templateOptions: ["general-board"],
    rows: 2,
    columns: 5,
    targetCount: 3,
    conceptAction: "计算小数乘整数的结果。",
    prompt: "计算 0.5 × 3，选择正确答案。",
    hint: "0.5 扩大10倍是 5。",
    label: "0.5 × 3",
  }),
  questionBank: bank("decimal-times-integer", "小数乘整数的计算", "小数点位置搞错", {
    1: [
      ["0.3 × 2 等于多少？", ["0.6", "6", "0.06", "60"], 0, "0.3 扩大10倍是 3，3×2=6，再缩小10倍是 0.6。", "先当整数算，再点小数点。"],
      ["0.5 × 4 等于多少？", ["2", "20", "0.2", "0.02"], 0, "5×4=20，0.5有一位小数，所以答案是2。", "积的小数位数等于被乘数的小数位数。"],
    ],
    2: [
      ["0.8 × 3 = ?", ["2.4", "24", "0.24", "0.8"], 0, "8×3=24，因为0.8有一位小数，所以是2.4。", "先把0.8看成8来计算。"],
      ["0.25 × 4 = ?", ["1", "10", "0.1", "100"], 0, "25×4=100，0.25有两位小数，所以是1。", "注意小数位数。"],
    ],
    3: [
      ["一个苹果0.3千克，5个苹果共多少千克？", ["1.5千克", "15千克", "0.15千克", "1.5克"], 0, "0.3×5=1.5千克。", "小数乘整数，结果单位要一致。"],
    ],
  }),
  summary: "你已经掌握小数乘整数的计算方法。",
  masteryHint: "先按整数乘法计算，再根据被乘数的小数位数确定积的小数点位置。",
  nextPreview: "下一课学习小数乘小数。",
},
```

- [ ] **Step 4: 更新 curriculum 的 id**

```javascript
export const curriculum = {
  id: "renjiao-grade5-volume1",  // 五年级上册
  // ...
};
```

- [ ] **Step 5: 更新 buildLessonsFromCurriculum**

确保新单元的 lessonPackage 被正确加载。

- [ ] **Step 6: 运行验证**

Run: `node --check src/data/mathCourse.js`
Expected: 无语法错误

- [ ] **Step 7: 提交**

```bash
git add src/data/mathCourse.js
git commit -m "feat: expand curriculum to 7 units for Grade 5 Semester 1"
```

---

## Task 2: 添加 learnMode 状态

**Files:**
- Modify: `src/utils/classroom.js:1-24` (createClassroomState)
- Modify: `src/utils/classroom.js:118-141` (advanceFlow - start 和 start-from-lesson)
- Modify: `src/utils/classroom.js:292-308` (skip-to-quiz case)

- [ ] **Step 1: 读取 classroom.js 当前 createClassroomState**

Run: 查看 `src/utils/classroom.js` 第1-24行

- [ ] **Step 2: 在 createClassroomState 中添加 learnMode**

```javascript
export function createClassroomState() {
  return {
    phase: "idle",
    lessonIndex: 0,
    // ... existing fields
    learnMode: "full",  // "full" = 完整学习, "skip" = 直接测验
    selectedUnitId: null,  // 选中的单元ID
    // ...
  };
}
```

- [ ] **Step 3: 更新 start 事件处理**

```javascript
case "start":
  return {
    ...createClassroomState(),
    phase: state.learnMode === "skip" ? "quizzing" : "introducing",
    lessonIndex: state.lessonIndex,
    learnMode: state.learnMode,
  };
```

- [ ] **Step 4: 更新 start-from-lesson 事件处理**

```javascript
case "start-from-lesson": {
  const targetIndex = event.lessonIndex ?? 0;
  const learnMode = event.learnMode ?? "full";
  return {
    ...createClassroomState(),
    lessonIndex: targetIndex,
    phase: learnMode === "skip" ? "quizzing" : "introducing",
    learnMode,
  };
}
```

- [ ] **Step 5: 更新 skip-to-quiz 事件处理**

```javascript
case "skip-to-quiz":
  return {
    ...createClassroomState(),
    lessonIndex: event.lessonIndex,
    phase: "quizzing",
    selectedQuizIndex: null,
    lastQuizResult: null,
    quizAttempt: 0,
    learnMode: "skip",
    isJumpLearn: true,
  };
```

- [ ] **Step 6: 更新 next-lesson 事件，保持 learnMode**

```javascript
case "next-lesson":
  return event.hasNextLesson
    ? {
        ...createClassroomState(),
        lessonIndex: state.lessonIndex + 1,
        phase: state.learnMode === "skip" ? "quizzing" : "introducing",
        learnMode: state.learnMode,
        // ... 其他字段
      }
    : {
        ...state,
        phase: "completed",
      };
```

- [ ] **Step 7: 提交**

```bash
git add src/utils/classroom.js
git commit -m "feat: add learnMode state for full/skip learning"
```

---

## Task 3: 重构首页知识图谱UI

**Files:**
- Modify: `src/main.js:332-375` (renderHero)
- Modify: `src/main.js:463-509` (renderEntryCard)
- Modify: `src/main.js:893-912` (renderCurrentPhase)
- Modify: `src/main.js:1164-1496` (handleClick)

- [ ] **Step 1: 创建 renderHomeScreen 函数**

在 `src/main.js` 中添加新函数 `renderHomeScreen()`，替换现有的 renderHero + renderEntryCard：

```javascript
function renderHomeScreen() {
  const graph = getKnowledgeGraph() || { units: [] };
  const progress = getProgress();
  
  // 构建单元进度映射
  const unitProgressMap = {};
  graph.units.forEach((unit) => {
    unitProgressMap[unit.unitId] = unit;
  });

  // 渲染单元节点
  const unitNodes = curriculum.units.map((unit, unitIndex) => {
    const storedUnit = unitProgressMap[unit.id] || { knowledgePoints: [] };
    const storedPointsMap = {};
    storedUnit.knowledgePoints.forEach((p) => {
      storedPointsMap[p.pointId] = p;
    });

    // 计算单元进度
    const completedCount = unit.knowledgePoints.filter((p) => {
      const stored = storedPointsMap[p.id];
      return stored && (stored.status === "completed" || stored.status === "skipped");
    }).length;
    const totalCount = unit.knowledgePoints.length;
    const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    // 渲染知识点节点
    const pointNodes = unit.knowledgePoints.map((point, pointIndex) => {
      const stored = storedPointsMap[point.id] || {};
      const status = stored.status || "not-started";
      const lessonIndex = stored.lessonIndex ?? point.sequence - 1;
      const isCurrent = lessonIndex === state.lessonIndex;

      return `
        <button
          type="button"
          class="kg-point ${status} ${isCurrent ? "is-current" : ""}"
          data-action="jump-to-lesson"
          data-unit-index="${unitIndex}"
          data-point-index="${pointIndex}"
          data-lesson-index="${lessonIndex}"
        >
          <span class="kg-point__icon">${getStatusIcon(status)}</span>
          <span class="kg-point__title">${point.title}</span>
          ${isCurrent ? '<span class="kg-point__badge">当前</span>' : ""}
        </button>
      `;
    }).join("");

    return `
      <div class="kg-unit" data-unit-index="${unitIndex}">
        <div class="kg-unit__header">
          <span class="kg-unit__progress-ring" data-progress="${progressPercent}">
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="16" fill="none" stroke="#e0e0e0" stroke-width="3"/>
              <circle cx="18" cy="18" r="16" fill="none" stroke="${progressPercent > 0 ? '#2E7D32' : '#e0e0e0'}" stroke-width="3"
                stroke-dasharray="${progressPercent} 100" transform="rotate(-90 18 18)"/>
            </svg>
            <span class="kg-unit__progress-text">${progressPercent}%</span>
          </span>
          <div class="kg-unit__info">
            <h3 class="kg-unit__title">${unit.title}</h3>
            <span class="kg-unit__count">${completedCount}/${totalCount} 知识点</span>
          </div>
        </div>
        <div class="kg-unit__points">
          ${pointNodes}
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="home-screen">
      <header class="home-header">
        <h1>小学数学 AI 课堂</h1>
        <p class="home-subtitle">五年级上册 · 人教版</p>
      </header>
      <section class="knowledge-graph">
        <h2 class="kg-title">知识图谱</h2>
        <p class="kg-subtitle">选择知识点开始学习</p>
        <div class="kg-grid">
          ${unitNodes}
        </div>
      </section>
      <section class="learn-mode-selector" id="learnModeSelector" style="display: none;">
        <p class="mode-selector__label">已选择：<strong id="selectedPointName"></strong></p>
        <p class="mode-selector__label">学习方式：</p>
        <div class="mode-selector__buttons">
          <button type="button" class="mode-btn is-selected" data-mode="full">
            <span class="mode-btn__icon">📖</span>
            <span class="mode-btn__text">完整学习</span>
            <span class="mode-btn__desc">讲解 → 练习 → 测验</span>
          </button>
          <button type="button" class="mode-btn" data-mode="skip">
            <span class="mode-btn__icon">📝</span>
            <span class="mode-btn__text">直接测验</span>
            <span class="mode-btn__desc">跳过讲解</span>
          </button>
        </div>
        <button type="button" class="primary-button" id="startLearningBtn">
          开始学习
        </button>
      </section>
    </div>
  `;
}
```

- [ ] **Step 2: 更新 handleClick 处理 jump-to-lesson**

```javascript
if (action === "jump-to-lesson") {
  const lessonIndex = Number(actionTarget.dataset.lessonIndex || 0);
  const unitIndex = Number(actionTarget.dataset.unitIndex);
  const pointIndex = Number(actionTarget.dataset.pointIndex);
  const unit = curriculum.units[unitIndex];
  const point = unit.knowledgePoints[pointIndex];
  
  // 显示学习模式选择器
  const selector = document.getElementById("learnModeSelector");
  const selectedName = document.getElementById("selectedPointName");
  if (selector && selectedName) {
    selectedName.textContent = `${unit.title} - ${point.title}`;
    selector.style.display = "block";
    // 保存选中状态
    state.selectedUnitId = unit.id;
    state.selectedPointId = point.id;
    state.selectedLessonIndex = lessonIndex;
    // 重置模式选择
    document.querySelectorAll(".mode-btn").forEach(btn => {
      btn.classList.toggle("is-selected", btn.dataset.mode === "full");
    });
  }
  return;
}

if (action === "select-learn-mode") {
  const mode = actionTarget.dataset.mode;
  document.querySelectorAll(".mode-btn").forEach(btn => {
    btn.classList.toggle("is-selected", btn.dataset.mode === mode);
  });
  return;
}

if (action === "start-learning") {
  const selector = document.getElementById("learnModeSelector");
  const selectedMode = document.querySelector(".mode-btn.is-selected");
  const mode = selectedMode?.dataset.mode || "full";
  
  updateState((current) =>
    advanceFlow(current, {
      type: "start-from-lesson",
      lessonIndex: state.selectedLessonIndex,
      learnMode: mode,
    }),
  );
  return;
}
```

- [ ] **Step 3: 更新 CSS 样式**

在 `src/styles/` 中添加或更新样式：

```css
.home-screen {
  max-width: 900px;
  margin: 0 auto;
  padding: 24px;
}

.home-header {
  text-align: center;
  margin-bottom: 32px;
}

.home-header h1 {
  font-size: 24px;
  font-weight: 500;
  color: #212121;
}

.home-subtitle {
  font-size: 14px;
  color: #757575;
}

.kg-title {
  font-size: 18px;
  font-weight: 500;
  color: #212121;
  margin-bottom: 8px;
}

.kg-subtitle {
  font-size: 14px;
  color: #757575;
  margin-bottom: 24px;
}

.kg-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.kg-unit {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  padding: 16px;
}

.kg-unit__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.kg-unit__progress-ring {
  width: 48px;
  height: 48px;
  position: relative;
}

.kg-unit__progress-ring svg {
  width: 100%;
  height: 100%;
}

.kg-unit__progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 11px;
  font-weight: 500;
  color: #424242;
}

.kg-unit__info {
  flex: 1;
}

.kg-unit__title {
  font-size: 16px;
  font-weight: 500;
  color: #212121;
  margin: 0;
}

.kg-unit__count {
  font-size: 12px;
  color: #757575;
}

.kg-unit__points {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
}

.kg-point {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  color: #424242;
  cursor: pointer;
  transition: all 0.2s;
}

.kg-point:hover {
  border-color: #1565C0;
  background: #E3F2FD;
}

.kg-point.is-current {
  border-color: #1565C0;
  background: #E3F2FD;
}

.kg-point.completed .kg-point__icon {
  color: #2E7D32;
}

.kg-point__icon {
  font-size: 12px;
  color: #757575;
}

.kg-point__badge {
  font-size: 10px;
  padding: 2px 6px;
  background: #1565C0;
  color: #fff;
  border-radius: 4px;
}

.learn-mode-selector {
  margin-top: 24px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  text-align: center;
}

.mode-selector__label {
  font-size: 14px;
  color: #424242;
  margin-bottom: 12px;
}

.mode-selector__buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-bottom: 16px;
}

.mode-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 16px 24px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 140px;
}

.mode-btn:hover {
  border-color: #1565C0;
}

.mode-btn.is-selected {
  border-color: #1565C0;
  background: #E3F2FD;
}

.mode-btn__icon {
  font-size: 24px;
}

.mode-btn__text {
  font-size: 14px;
  font-weight: 500;
  color: #212121;
}

.mode-btn__desc {
  font-size: 12px;
  color: #757575;
}
```

- [ ] **Step 4: 更新 renderCurrentPhase 中的 idle 处理**

```javascript
function renderCurrentPhase(lesson, pkg) {
  switch (state.phase) {
    case "idle":
      return renderHomeScreen();  // 改用新的首页
    // ... 其他 case
  }
}
```

- [ ] **Step 5: 提交**

```bash
git add src/main.js src/styles/theme.css
git commit -m "feat: replace home screen with visual knowledge graph"
```

---

## Task 4: 验证和测试

**Files:**
- No file changes (testing only)

- [ ] **Step 1: 启动开发服务器**

Run: `npm run dev`
Expected: Server running at http://localhost:3000

- [ ] **Step 2: 打开浏览器测试首页**

Navigate to http://localhost:3000
Expected: 显示知识图谱，包含7个单元

- [ ] **Step 3: 测试点击知识点显示选择器**

Click on any knowledge point
Expected: 显示学习模式选择器

- [ ] **Step 4: 测试完整学习流程**

1. 选择知识点
2. 选择"完整学习"
3. 点击"开始学习"
4. 验证进入讲解阶段

- [ ] **Step 5: 测试直接测验流程**

1. 选择知识点
2. 选择"直接测验"
3. 点击"开始学习"
4. 验证直接进入测验阶段

- [ ] **Step 6: 测试知识图谱状态更新**

完成一个知识点后
Expected: 知识图谱中该点显示✓

- [ ] **Step 7: 运行单元测试**

Run: `npm test`
Expected: 所有测试通过

- [ ] **Step 8: 提交**

```bash
git add -A
git commit -m "test: verify knowledge graph navigation and learn mode"
```

---

## 验收标准检查

| 功能 | 验收条件 | 状态 |
|------|----------|------|
| 知识图谱显示 | 首页显示所有7个单元 | ⬜ |
| 节点点击跳转 | 点击知识点后显示学习模式选择 | ⬜ |
| 学习模式选择 | 可选择完整学习或直接测验 | ⬜ |
| 完整学习流程 | 讲解 → 交互 → 测验 → 总结 | ⬜ |
| 直接测验流程 | 直接进入测验 → 总结 | ⬜ |
| 单元数据完整 | 7个单元数据都已添加 | ⬜ |
