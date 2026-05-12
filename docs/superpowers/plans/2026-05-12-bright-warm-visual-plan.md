# 明亮温馨视觉风格改造实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将界面从冷暗科技风改造为明亮温馨的「阳光书房」风格

**Architecture:** 仅修改 CSS 变量层（`theme.css`）和基础样式层（`global.css`），不改动组件结构。所有颜色通过 CSS 变量统一管理，组件继承变量自动换肤。

**Tech Stack:** 纯 CSS，无新依赖

---

## 文件结构

| 文件 | 改动内容 |
|------|---------|
| `src/styles/theme.css` | 替换所有 CSS 变量（背景/文字/强调色/语义色） |
| `src/styles/global.css` | body 背景、按钮样式、卡片样式、字体回退 |

---

## 改造任务

### Task 1: 替换 theme.css 变量

**文件:** `src/styles/theme.css`

- [ ] **Step 1: 读取当前 theme.css**

```css
/* 当前内容 */
:root {
  color-scheme: dark;
  --bg: #081321;
  --bg-elevated: #0f1b2d;
  --panel: #11213a;
  --panel-soft: #152847;
  --text: #f5f7fb;
  --muted: #9eb0d0;
  --border: rgba(255, 255, 255, 0.1);
  --accent: #6ad7ff;
  --accent-2: #ffd166;
  --success: #75e0a6;
  --danger: #ff7aa2;
  font-family: "Avenir Next", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}
```

- [ ] **Step 2: 替换为新变量**

```css
:root {
  color-scheme: light;
  --bg: #FFFBF5;
  --bg-elevated: #FFFFFF;
  --panel: #FFFFFF;
  --panel-soft: #FFF5EC;
  --text: #3D2C1E;
  --muted: #8B7355;
  --border: #F0E6D3;
  --accent: #FF8C5A;
  --accent-2: #FFD166;
  --accent-soft: #FFF0E8;
  --success: #6BBF7A;
  --danger: #E57373;
  --info: #7BBFFF;
  font-family:
    "Noto Serif SC",
    "Noto Sans SC",
    "PingFang SC",
    "Microsoft YaHei",
    sans-serif;
}
```

- [ ] **Step 3: 运行测试确认无破坏**

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs tests/tts.test.mjs tests/progress.test.mjs
```

Expected: 36/36 PASS

- [ ] **Step 4: 提交**

```bash
git add src/styles/theme.css
git commit -m "feat: apply warm bright color scheme to theme.css"
```

---

### Task 2: 改造 global.css 背景与按钮

**文件:** `src/styles/global.css`

- [ ] **Step 1: 替换 body 背景**

找到（约第 11-18 行）:
```css
body {
  margin: 0;
  background:
    radial-gradient(circle at top left, rgba(106, 215, 255, 0.14), transparent 28%),
    radial-gradient(circle at top right, rgba(255, 209, 102, 0.12), transparent 24%),
    linear-gradient(180deg, #05101d 0%, #081321 100%);
  color: var(--text);
}
```

替换为:
```css
body {
  margin: 0;
  background: #FFFBF5;
  color: var(--text);
}
```

- [ ] **Step 2: 更新 hero 区域背景**

找到（约第 56-61 行）:
```css
background:
  linear-gradient(180deg, rgba(18, 34, 58, 0.94), rgba(11, 19, 33, 0.96)),
  radial-gradient(circle at top right, rgba(106, 215, 255, 0.18), transparent 26%);
```

替换为:
```css
background: #FFFFFF;
```

并更新 border 为 `--border`，box-shadow 改为暖色阴影:
```css
border: 1px solid var(--border);
box-shadow: 0 4px 20px rgba(61, 44, 30, 0.08);
```

- [ ] **Step 3: 更新 hero__note 背景**

找到（约第 66-71 行）:
```css
background: rgba(11, 20, 35, 0.82);
```

替换为:
```css
background: var(--panel-soft);
```

- [ ] **Step 4: 更新 primary-button 样式**

找到 primary-button 样式块（约第 783-800 行），替换为:
```css
.primary-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--accent), #FF7043);
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(255, 140, 90, 0.25);
  transition: all 0.2s ease;
}

.primary-button:hover {
  background: linear-gradient(135deg, #FF7043, #FF5722);
  box-shadow: 0 6px 20px rgba(255, 140, 90, 0.35);
  transform: translateY(-1px);
}

.primary-button:active {
  transform: translateY(0);
}
```

- [ ] **Step 5: 更新 secondary-button 样式**

替换 border-radius 为 14px，背景为透明，边框为 `--border`。

- [ ] **Step 6: 运行测试确认无破坏**

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs tests/tts.test.mjs tests/progress.test.mjs
```

Expected: 36/36 PASS

- [ ] **Step 7: 提交**

```bash
git add src/styles/global.css
git commit -m "feat: apply warm bright styles to global.css"
```

---

### Task 3: 更新卡片与课程路径样式

**文件:** `src/styles/global.css`

- [ ] **Step 1: 更新 entry-card 样式**

找到 entry-card 样式块（约第 141-163 行），替换背景和边框:
```css
.entry-card {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin-bottom: 18px;
  padding: 22px 24px;
  border-radius: 24px;
  border: 1px solid var(--border);
  background: #FFFFFF;
  box-shadow: 0 4px 20px rgba(61, 44, 30, 0.1);
}
```

- [ ] **Step 2: 更新 course-step 样式**

找到 course-step 样式块（约第 98-129 行），替换背景和边框:
```css
.course-step {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid var(--border);
  background: #FFFFFF;
  color: var(--muted);
}
```

更新 is-active 和 is-complete 样式使用新色:
```css
.course-step.is-active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.course-step.is-complete .course-step__index {
  background: rgba(107, 191, 122, 0.16);
  color: var(--success);
}
```

- [ ] **Step 3: 更新 panel 卡片样式**

找到 panel 相关样式，更新背景为白色/暖桃色，边框为暖米色。

- [ ] **Step 4: 运行 smoke test**

```bash
node scripts/smoke.mjs
```

Expected: Smoke check passed

- [ ] **Step 5: 提交**

```bash
git add src/styles/global.css
git commit -m "feat: update card and course path styles to warm theme"
```

---

### Task 4: 验证完整效果

- [ ] **Step 1: 启动开发服务器**

```bash
npm run dev
```

- [ ] **Step 2: 在浏览器中验证**

打开 http://localhost:3000 检查：
- 背景为温暖米白色（无冷色调渐变）
- 按钮为暖珊瑚橙色
- 卡片为白色/暖桃色
- 文字为深棕色，不刺眼

- [ ] **Step 3: 运行全量测试**

```bash
node --test tests/classroom.test.mjs tests/interactionBoard.test.mjs tests/quiz.test.mjs tests/tts.test.mjs tests/progress.test.mjs
```

Expected: 36/36 PASS

- [ ] **Step 4: 运行 smoke test**

```bash
node scripts/smoke.mjs
```

Expected: Smoke check passed

- [ ] **Step 5: 提交最终改动**

```bash
git add -A
git commit -m "feat: apply bright warm visual theme across all styles"
```

---

## 验收标准

- [ ] 页面背景为温暖米白色（`#FFFBF5`），无冷色调渐变
- [ ] 按钮为暖珊瑚橙色（`#FF8C5A`），有柔和阴影
- [ ] 卡片为白色/暖桃色，圆角 20-24px
- [ ] 文字为深棕色（`#3D2C1E`），不刺眼
- [ ] 完成状态显示柔和绿色
- [ ] 所有测试通过（36/36）
- [ ] smoke check 通过