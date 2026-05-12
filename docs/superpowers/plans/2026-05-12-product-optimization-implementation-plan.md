# 产品优化实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完成 5 项产品优化：TTS声音切换、题库扩展、5页分页结构、知识图谱导航、学生跳过功能

**Architecture:**
- Task 1-2: 独立改动（配置/数据），无架构影响
- Task 3: 幻灯片数据结构扩展，新增 type 字段
- Task 4: 新增知识图谱导航组件和 localStorage 结构
- Task 5: 复用知识图谱的跳过状态，无新增文件

---

## 文件结构

| 任务 | 新建文件 | 修改文件 |
|------|---------|---------|
| Task 1 | - | `src/services/tts.js` |
| Task 2 | - | `src/data/mathCourse.js` |
| Task 3 | - | `src/data/mathCourse.js` |
| Task 4 | `src/utils/knowledgeGraph.js` | `src/main.js`, `src/styles/global.css` |
| Task 5 | - | `src/main.js`, `src/utils/classroom.js` |

---

## 实施顺序

### 阶段 1：基础数据改动（可并行）

#### Task 1: TTS 声音切换

**文件:** `src/services/tts.js:22`

- [ ] **Step 1: 修改 voice_id 配置**

找到：
```js
minimaxVoiceId: "female-chengshu"
```

替换为：
```js
minimaxVoiceId: "female-yu"
```

- [ ] **Step 2: 运行 TTS 测试确认声音可用**

需要 MiniMax API key 在 .env 中配置。

- [ ] **Step 3: 提交**

```bash
git add src/services/tts.js
git commit -m "feat: switch TTS voice to female-yu for clearer teaching tone"
```

---

#### Task 2: 题库扩展（每星 3 道）

**文件:** `src/data/mathCourse.js`

需要为每课的 `questionBank[1]`、`questionBank[2]`、`questionBank[3]` 各补充 1 道新题。

题库格式：
```js
questionBank: {
  1: [q1, q2, q3],  // 新增 q3
  2: [q1, q2, q3],  // 新增 q3
  3: [q1, q2, q3],  // 新增 q3
  4: [q1, q2],      // 不变
  5: [q1, q2],      // 不变
}
```

每道题格式：
```js
{
  id: "fraction-meaning-1-3",       // 唯一ID
  difficulty: 1,                    // 1-5
  difficultyLabel: "概念识别",
  skillTarget: "用分数表示平均分后的部分",
  misconception: "混淆分子和分母",
  prompt: "题目文字",
  options: ["选项A", "选项B", "选项C", "选项D"],
  answerIndex: 0,                  // 正确答案索引
  explanation: "答对后的解析",
  retryHint: "答错后的提示",
}
```

**共 7 节课，每节课需要新增 3 道题（1-3星各1道），共 21 道新题。**

- [ ] **Step 1: 确认题库格式**

阅读 `src/data/mathCourse.js`，查看当前每课 questionBank 结构。

- [ ] **Step 2: 为每节课补充 3 道题**

按照上述格式，为每课的 questionBank[1]、questionBank[2]、questionBank[3] 各添加 1 道新题。

- [ ] **Step 3: 运行测试验证**

```bash
node --test tests/quiz.test.mjs
```

Expected: 所有测试通过（validateQuestionBank 检查每星必须有 3 道题）

- [ ] **Step 4: 提交**

```bash
git add src/data/mathCourse.js
git commit -m "feat: expand question bank to 3 questions per star (1-3)"
```

---

### 阶段 2：幻灯片结构（依赖 Task 2）

#### Task 3: 5 页分页结构

**文件:** `src/data/mathCourse.js`

当前每课 3 个 slide，目标 5 个 slide：

```js
slides: [
  { title, body, note, order: 1, type: "intro" },        // 新增 - AI生成引入
  { title, body, note, order: 2, type: "concept" },     // 原slide[0]
  { title, body, note, order: 3, type: "feature" },     // 原slide[1]
  { title, body, note, order: 4, type: "example" },     // 原slide[2]
  { title, body, note, order: 5, type: "application" }, // 新增 - 应用
]
```

**新增的两个 slide 需要内容填充：**

1. **slide[0] 引入页** — 从生活实例切入，格式：
   ```js
   {
     title: "思考",
     body: "把 3 个月饼平均分给 4 个人，每个人得到几个月饼？",
     note: "用生活问题引出分数概念",
     order: 1,
     type: "intro"
   }
   ```

2. **slide[4] 应用页** — 应用或延伸，格式：
   ```js
   {
     title: "练一练",
     body: "把一个蛋糕平均分成 8 份，取其中的 3 份，用分数怎么表示？",
     note: "巩固分数的书写方式",
     order: 5,
     type: "application"
   }
   ```

- [ ] **Step 1: 更新 slide 数据结构**

为每个 lesson 的 slides 数组新增 2 个 slide 对象：
- `slides[0]` 为 intro 类型
- `slides[4]` 为 application 类型
- 原 slides[0-2] 的 type 改为 concept/feature/example

- [ ] **Step 2: 运行测试验证**

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs
```

Expected: 测试通过

- [ ] **Step 3: 提交**

```bash
git add src/data/mathCourse.js
git commit -m "feat: expand slides to 5-page structure with intro and application"
```

---

### 阶段 3：知识图谱（依赖 Task 3）

#### Task 4: 知识图谱可点选

**新建:** `src/utils/knowledgeGraph.js`

```js
// 导出函数：
// getKnowledgeGraph(): 读取 localStorage 中的知识图谱
// saveKnowledgeGraph(graph): 写入 localStorage
// updateKnowledgePointStatus(unitId, pointId, status): 更新单个知识点状态
// getUnitProgress(unitId): 获取单元进度百分比
// resetKnowledgeGraph(): 重置所有进度

const STORAGE_KEY = "math-classroom:knowledge-graph";
```

**localStorage 数据结构：**
```js
{
  units: [
    {
      unitId: "fraction-meaning-and-properties",
      knowledgePoints: [
        { pointId: "fraction-meaning", status: "completed", lessonIndex: 0 },
        { pointId: "fraction-division", status: "in-progress", lessonIndex: 1 },
        // ...
      ]
    }
  ]
}
```

**文件:** `src/main.js`

1. 新增 `renderKnowledgeGraph()` 函数 — 渲染两层可展开的导航
2. 在 `render()` 中，当 `state.phase === "idle"` 时，替换 `renderEntryCard` 为 `renderKnowledgeGraph`
3. 处理点击事件：展开/收起单元、点击知识点开始学习

**UI 结构：**
```
├── 五年级下册
│   ├── ▼ 分数的意义和性质（展开）
│   │   ├── ○ 分数的意义
│   │   ├── → 分数与除法
│   │   ├── ✓ 真分数和假分数
│   │   ├── ⊘ 分数的基本性质（已跳过）
│   │   ├── ○ 约分
│   │   ├── ○ 通分
│   │   └── ○ 分数和小数的互化
│   └── ▶ 小数的意义和性质（收起）
```

**文件:** `src/styles/global.css`

新增知识图谱样式：
- `.knowledge-graph` — 图谱容器
- `.kg-unit` — 单元项
- `.kg-point` — 知识点项
- 状态颜色：未开始/进行中/已完成/已跳过

**依赖警告逻辑：**
在 `advanceFlow` 中新增检测，当学生跳到有前置依赖的知识点时：
```js
case "start-from-lesson":
  // 检测是否有未完成的前置知识点
  // 如有，设置 warningJump: true
```

- [ ] **Step 1: 实现 knowledgeGraph.js 工具函数**
- [ ] **Step 2: 实现 renderKnowledgeGraph UI**
- [ ] **Step 3: 添加 kg-unit、kg-point 等 CSS 样式**
- [ ] **Step 4: 实现依赖警告逻辑**
- [ ] **Step 5: 运行测试**
- [ ] **Step 6: 提交**

---

### 阶段 4：学生跳过功能（依赖 Task 4）

#### Task 5: 跳过讲解直接测试

**文件:** `src/main.js`

在知识点入口页面，当用户选择"跳过讲解"时：
1. 调用 `advanceFlow(state, { type: "skip-to-quiz", lessonIndex: N })`
2. 状态机直接进入 `quizzing` 阶段，跳过 `introducing`、`explaining`、`interacting`
3. 完成后标记为"跳跃完成"

**文件:** `src/utils/classroom.js`

在 `advanceFlow` 中新增：
```js
case "skip-to-quiz":
  return {
    ...createClassroomState(),
    lessonIndex: event.lessonIndex,
    phase: "quizzing",
    quizStepIndex: 0,
    selectedQuizIndex: null,
    lastQuizResult: null,
    quizAttempt: 0,
    // 标记为跳跃学习
    isJumpLearn: true,
  };
```

- [ ] **Step 1: 实现 skip-to-quiz 事件类型**
- [ ] **Step 2: 在 UI 中添加"跳过讲解"按钮**
- [ ] **Step 3: 运行测试验证**
- [ ] **Step 4: 提交**

---

## 验收标准

- [ ] Task 1: TTS 声音切换完成
- [ ] Task 2: 每星 3 道题，共 9 道/课
- [ ] Task 3: 每课 5 页幻灯片（intro/concept/feature/example/application）
- [ ] Task 4: 知识图谱可展开/收起，状态显示正确，依赖警告生效
- [ ] Task 5: 跳过讲解直接进入测验
- [ ] 所有测试通过（36/36+）
- [ ] smoke check 通过