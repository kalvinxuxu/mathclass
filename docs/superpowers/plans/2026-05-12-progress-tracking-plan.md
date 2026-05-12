# 学习记录与断点续学实施计划

## 目标

在 localStorage 中记录学习进度，下次打开时提供续学入口。

---

## 设计决策

| 决策 | 选择 |
|------|------|
| 存储方式 | localStorage |
| 记录内容 | 完成课 index + 完成时间戳 |
| 用户可见价值 | 断点续学 |

---

## 数据模型

```js
// localStorage key: "math-classroom:progress"
{
  lastLessonIndex: 2,        // 最后完成的课 index
  lastLessonId: "fraction-division",
  completedAt: 1747065600000, // timestamp
  completedLessons: [0, 1, 2] // 已完成的课 index 列表
}
```

---

## 写入时机

`phase === "summarizing"` 时写入 localStorage（课测验全部答对后）。

---

## 续学入口 UI

当 `lastLessonIndex > 0` 时，在 entry card 区域显示续学提示：

```
┌─────────────────────────────────────────┐
│  继续学习                                 │
│  上次学到：分数与除法 · 第 2 课           │
│  [继续上次学习]  [从新课开始]             │
└─────────────────────────────────────────┘
```

- **继续上次学习** → 直接进入 lastLessonIndex 那节课
- **从新课开始** → 从第一节开始，正常流程

---

## 实现任务

### Task 1: 学习记录存储模块

**新建:** `src/utils/progress.js`

```js
// getProgress(): 读取 localStorage 中的学习进度
// saveProgress(lessonIndex, lessonId): 写入 localStorage
// clearProgress(): 清除记录（调试用）
```

### Task 2: summarizing 阶段触发记录写入

**修改:** `src/main.js`

- `phase === "summarizing"` 时调用 `saveProgress`
- 写入后刷新 entry card 显示

### Task 3: 续学入口 UI

**修改:** `src/main.js`

- `renderEntryCard()` 检查 `getProgress()`
- 如果有记录，显示续学入口
- "继续上次学习" → `advanceFlow({ type: "start-from-lesson", lessonIndex })`
- "从新课开始" → `advanceFlow({ type: "start" })`

### Task 4: 状态机支持续学跳转

**修改:** `src/utils/classroom.js`

- `advanceFlow` 新增 `start-from-lesson` 事件类型
- 直接跳转到指定 lessonIndex，保持其他状态干净

### Task 5: 测试覆盖

**新建:** `tests/progress.test.mjs`

- 读取空记录返回 null
- 写入后读取数据一致
- 续学跳转状态正确

---

## 验收标准

- [ ] localStorage 中能正确读写学习进度
- [ ] 完成一课后刷新页面，记录不丢失
- [ ] 续学入口显示上次学到的课程名和课次
- [ ] 点击"继续上次学习"直接进入那节课
- [ ] 点击"从新课开始"从头开始
- [ ] 单元测试通过
