# 视觉风格改造设计文档

**改造目标：** 将界面从「冷暗科技风」调整为「明亮温馨阳光书房」风格

**改造范围：** `src/styles/theme.css`、`src/styles/global.css`

---

## 设计理念：「阳光书房」

整体感受像一个温暖的学习空间 — 有阳光、有温度、让学生感到放松和被鼓励。

放弃冷、暗的蓝黑色调，改为柔和的奶油白底 + 暖色调点缀。

---

## 配色方案

```css
:root {
  /* 背景层 */
  --bg: #FFFBF5;           /* 温暖的米白，像纸张 */
  --bg-elevated: #FFFFFF;  /* 纯白面板 */
  --panel: #FFF5EC;        /* 暖桃色卡片 */
  --panel-soft: #FFFBF5;   /* 浅米色辅助 */

  /* 文字层 */
  --text: #3D2C1E;         /* 深棕，温和不刺眼 */
  --muted: #8B7355;        /* 暖灰棕次级文字 */

  /* 边框 */
  --border: #F0E6D3;       /* 暖米色分隔线 */

  /* 强调色 */
  --accent: #FF8C5A;       /* 暖珊瑚橙，活力感 */
  --accent-2: #FFD166;      /* 阳光金，用于高亮 */
  --accent-soft: #FFF0E8;   /* 珊瑚橙浅，用于选中态 */

  /* 语义色 */
  --success: #6BBF7A;       /* 柔和绿，完成/正确 */
  --danger: #E57373;        /* 柔和红，错误/警告 */
  --info: #7BBFFF;          /* 柔和蓝，提示信息 */
}
```

---

## 字体规范

```css
font-family:
  "Noto Serif SC",           /* 思源宋体-标题 */
  "Noto Sans SC",            /* 思源黑体-正文 */
  "PingFang SC",
  "Microsoft YaHei",
  sans-serif;
```

- **标题**：思源宋体，有书本感和学术感，适合学习场景
- **正文**：思源黑体，清晰易读

---

## 组件改造细节

### Body 背景

**Before:**
```css
body {
  background:
    radial-gradient(circle at top left, rgba(106, 215, 255, 0.14), transparent 28%),
    radial-gradient(circle at top right, rgba(255, 209, 102, 0.12), transparent 24%),
    linear-gradient(180deg, #05101d 0%, #081321 100%);
  color: var(--text);
}
```

**After:**
```css
body {
  background: #FFFBF5;
  color: var(--text);
}
```

简化背景为纯米白，避免冷色调渐变。

---

### 按钮

**Primary Button:**
- 背景：`--accent`（珊瑚橙）
- 文字：白色
- 圆角：14px
- 阴影：柔和暖色阴影 `0 4px 16px rgba(255, 140, 90, 0.25)`
- Hover：加深 5%

**Secondary Button:**
- 背景：透明
- 边框：`--border`
- 文字：`--text`
- 圆角：14px

---

### 卡片（Panel）

- 背景：`--panel`（暖桃色或白色）
- 圆角：20-28px
- 边框：`--border`（1px 暖米色）
- 阴影：`0 2px 12px rgba(61, 44, 30, 0.08)`（不发光）
- Hover：轻微提升阴影

---

### 课程路径（Course Steps）

- 待完成：边框 `--border`，背景 `--bg-elevated`
- 进行中：边框 `--accent`，背景 `--accent-soft`
- 已完成：背景 `rgba(107, 191, 122, 0.12)`，文字 `--success`

---

### 入口卡片（Entry Card）

- 背景：白色 + 左侧 `--accent` 色带（4px 宽）
- 圆角：24px
- 阴影：`0 4px 20px rgba(61, 44, 30, 0.1)`

---

### 状态标签（Status Pill）

- 已掌握：`--success` 背景浅色
- 进行中：`--accent` 背景浅色
- 待开始：灰底

---

## 改造文件清单

| 文件 | 改动内容 |
|------|---------|
| `src/styles/theme.css` | 替换所有 CSS 变量（背景/文字/强调色/语义色） |
| `src/styles/global.css` | body 背景、按钮阴影、卡片边框、字体回退 |

---

## 验收标准

- [ ] 页面背景为温暖米白色（`#FFFBF5`），无冷色调
- [ ] 按钮为暖珊瑚橙色（`#FF8C5A`），有柔和阴影
- [ ] 卡片为白色/暖桃色，圆角 20-24px
- [ ] 文字为深棕色（`#3D2C1E`），不刺眼
- [ ] 完成状态显示柔和绿色
- [ ] 所有测试通过（36/36）
- [ ] smoke check 通过

---

## 附录：色值对照表

| 用途 | Before | After |
|------|--------|-------|
| 背景 | `#081321` | `#FFFBF5` |
| 面板 | `#11213a` | `#FFFFFF` / `#FFF5EC` |
| 文字 | `#f5f7fb` | `#3D2C1E` |
| 次级文字 | `#9eb0d0` | `#8B7355` |
| 强调 | `#6ad7ff` | `#FF8C5A` |
| 成功 | `#75e0a6` | `#6BBF7A` |
| 边框 | `rgba(255,255,255,0.1)` | `#F0E6D3` |