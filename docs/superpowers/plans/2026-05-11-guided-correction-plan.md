# 引导式错题纠正增强实施计划

## 目标

把答错后的纠正从"再看一遍再试"升级为"引导式分步纠错"：

1. 答错后显示 retryHint（简短提示）
2. 进入 correcting 阶段，展示引导题（从题库 4-5 星抽取）
3. 做对引导题 → 解锁原题重试
4. 做错引导题 → 继续展示下一道引导题

---

## 核心设计决策

| 决策 | 选择 |
|------|------|
| 纠错体验 | 引导式分步纠错 |
| 引导题来源 | 从题库抽取（4-5 星） |
| 纠错后处理 | 自动解锁原题重试 |
| UI 展示方式 | 替换测验面板 |

---

## 状态流转

```
submit-quiz (错) → correcting (展示引导题)
     ↓
做对引导题 → 下一道 / 解锁原题
做错引导题 → 下一道引导题（降级到 3 星）
     ↓
原题重试 → 正确 → summarizing
         → 再错 → 再次引导题
```

---

## 数据模型

### 新增状态字段（classroom.js）

```js
correctionStepIndex: 0,    // 当前引导题下标
```

### 引导题抽取（quiz.js 新增函数）

```js
selectGuideQuestions(questionBank, count, excludeIds)
// 从 questionBank[5] 优先抽取，不够再从 questionBank[4] 补充
// excludeIds: 排除与原题 ID 相同的题目
// 返回 count 道引导题
```

---

## 实现任务

### Task 1: 添加引导题抽取函数

**文件:** `src/utils/quiz.js`

- 新增 `selectGuideQuestions(questionBank, count, excludeIds)`
- 优先从难度 5 星抽取，不够再从 4 星
- 排除与原题相同的 ID
- 单元测试覆盖

### Task 2: 更新 classroom 状态

**文件:** `src/utils/classroom.js`

- `createClassroomState` 新增 `correctionStepIndex: 0`
- `advanceFlow` 新增 `guide-step` 事件类型
- `correcting` 阶段行为改为展示引导题（不是重试原题）
- `next-lesson` 重置 `correctionStepIndex: 0`

### Task 3: 渲染引导题 UI

**文件:** `src/main.js`

- `phase === "correcting"` 时渲染引导题面板（替换原测验面板）
- 面板标题改为「引导纠错」
- 显示星级标签（4-5 星）
- 提交引导题后反馈并展示「下一步」按钮
- 最后一道引导题做对后 → 返回 `quizzing` 重试原题

### Task 4: 测试覆盖

**文件:** `tests/classroom.test.mjs`, `tests/quiz.test.mjs`

- 引导题抽取函数测试
- correcting 阶段状态推进测试
- 引导题全对后解锁原题测试

### Task 5: 更新文档

**文件:** `docs/development-guide.md`

- 当前进度更新

---

## 验收标准

- [x] 答错测验后进入 correcting 阶段
- [x] correcting 阶段自动展示引导题（4-5星抽取，不经按钮触发）
- [x] 引导题星级为 4 星或 5 星
- [x] 做对引导题后出现「下一步」按钮（最后一道显示"重新挑战原题"）
- [x] 做完最后一道引导题后回到 quizzing 重试原题
- [x] 原题答对后正常进入 summarizing
- [x] 单元测试全部通过（29/29 通过）
