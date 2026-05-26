# Grade 5 题图一致性设计稿

## 1. 背景

当前 grade 5 课堂的“视觉修复”仍然停留在较弱口径：

- lesson 有 `visual` 或 `slideVisuals` 就算“有图”
- 页面能渲染出某个 SVG 就算“修复完成”

但实际浏览器检查已经证明，这个口径不足以支撑数学教学：

- 同一道题的题干参数和图中参数不一致
- 一个知识点内多道题复用同一张静态图
- 练习题和测验题沿用 lesson 级图，导致图题错配
- 长方体、正方体、旋转、折线统计图等知识点仍存在空白图或未实现图
- 同一知识点下的题链经常只是同一组数字、同一视觉结构的正算/反算重复

用户要求的目标不是“grade 5 课程里有图”，而是：

`只要某道题需要图，这道题就必须有自己的图，而且图中参数必须和题干一致；同一知识点的题链不能靠同数字、同结构重复来伪装练习量。`

## 2. 问题诊断

### 2.1 现有取图逻辑过于宽松

`src/utils/lessonVisual.js` 当前逻辑：

1. quiz 阶段优先读 `quiz.visual`
2. slides / speaking 阶段优先读 `lesson.slideVisuals[slideIndex]`
3. 否则直接回退到 `lesson.visual`

这意味着：

- 某题没有独立 visual 时，会静默复用 lesson 级共享图
- 题图不一致不会暴露成错误，而会表现为“有图但错图”

### 2.2 quiz 题链没有题级 visual 绑定

`src/utils/quiz.js` 中 `selectQuizChain()` 只复制题目对象并补 `step`，不负责：

- 绑定题级 visual
- 校验题级 visual 是否存在
- 避免同构重复题

### 2.3 当前数据模型默认允许共享图

当前课堂模型依赖：

- `lesson.visual`
- `lesson.slideVisuals`
- `questionBank`

这天然鼓励“一个 lesson 一张图”，而不是“一个题目一个图”。

### 2.4 renderer 支持范围不完整

当前已知问题包括：

- 部分几何 sceneType 只覆盖面积推导，不覆盖更多题级实例
- 长方体 / 正方体题、旋转题、折线统计图缺少真正可运行的题级 renderer
- 数据里即便写了 visual，sceneType 不支持时仍会出现空白图

### 2.5 题链设计缺少教学递进约束

当前同一知识点下，常见重复模式是：

- 同一组数字
- 同一视觉结构
- 一题正算，一题反算

这种“镜像重复”不能有效支持理解迁移。

## 3. 目标

本轮目标是把 grade 5 从“lesson 级有图”升级到“题级图题一致”。

本轮必须达成：

- 任何需要图的讲解题、例题、练习题、测验题，都有题级 visual
- 图中参数和题干参数逐题一致
- 不允许 lesson 级共享图兜底
- 不允许一个知识点内多道题复用同一数字、同一视觉结构来伪造题链
- 当前 grade 5 所有活跃视觉知识点都要有真实 renderer 支持

本轮不追求：

- grade 5 以外学段全量迁移
- 高级动画或拖拽仿真
- 通用出题引擎的一次性彻底重构

## 4. 核心原则

### 4.1 题目是视觉的唯一归属单位

visual 必须绑定到具体题目，而不是绑定到 lesson。

### 4.2 N 道题必须对应 N 个题级图

如果一个知识点内有 `N` 道需要图的题，就必须存在 `N` 份题级 visual 或 `N` 份题级 `visualSpec`。

### 4.3 禁止 lesson 级共享图兜底

`lesson.visual` 不能再作为 grade 5 正式课堂的可接受图源。

缺图必须显式暴露为开发错误，而不是静默复用上一张图或 lesson 图。

### 4.4 图中参数必须受题干驱动

图的数值、标注、视角、辅助线、坐标、数据点，必须由当前题目数据决定，而不是由知识点模板默认决定。

### 4.5 题链必须有认知递进，不能镜像重复

相邻题或同一题链中的关键题，不能只是：

- 同一组数字
- 同一视觉结构
- 同一上下文
- 正算 / 反算镜像

## 5. 方案比较

### 方案 A：保留 lesson.visual，只补更多题级字段

做法：

- 保留 lesson 级 visual
- 对部分题补 question.visual
- 继续允许 fallback

优点：

- 改动最小

缺点：

- 无法根治错图
- lesson 级共享图会继续掩盖缺图
- 验收边界模糊

不推荐。

### 方案 B：全部改成参数化模板

做法：

- 不保存题级 visual 对象
- 所有题只保留 `visualSpec`
- renderer 统一按 spec 生成图

优点：

- 结构最统一
- 长期维护性较好

缺点：

- 一次性改动过大
- 现有静态 visual 数据难以平滑迁移

适合作为长期方向，不适合作为这次 recovery 的第一步。

### 方案 C：题级视觉为主，允许静态 visual 与 visualSpec 共存

做法：

- 取消 grade 5 对 `lesson.visual` 的依赖
- 讲解页使用题级 `slideVisuals`
- 练习 / 测验使用 `question.visual` 或 `question.visualSpec`
- renderer 同时支持静态题级 visual 与参数化题级 spec

优点：

- 直接命中当前 bug
- 可分批迁移
- 兼容现有部分 visual 数据

缺点：

- 数据层会短期同时存在 visual 与 visualSpec 两种形式

推荐采用方案 C。

## 6. 目标数据模型

### 6.1 lesson 级共享 visual 退出正式主流程

grade 5 lesson package 中：

- `lesson.visual` 不再作为课堂、练习、测验可消费字段
- 该字段最多保留作过渡期兼容，但新渲染链不再读取它

### 6.2 讲解页改为题级 visual

讲解页需要支持一页多题，因此 `slideVisuals` 不能再理解为“每页一张图”，而应改为与讲解题实例对齐。

建议结构：

```js
slides: [
  {
    id: "triangle-area-example-1",
    prompt: "三角形底是6厘米，高是4厘米，面积是多少？",
    visual: { ... } // 或 visualSpec
  }
]
```

如果保留 `slideVisuals` 字段，则必须与 `slides` 一一对应，且每个 slide 只承载一个题目实例。

### 6.3 练习 / 测验统一使用题级 visual

建议结构：

```js
questionBank: {
  1: [
    {
      id: "triangle-area-q1",
      prompt: "...",
      options: [...],
      answerIndex: 0,
      visual: { ... },
      skillType: "direct_compute",
      structureSignature: "triangle-area-direct",
      valueSignature: "b6-h4"
    }
  ]
}
```

如果使用参数化模式：

```js
{
  visualSpec: {
    domain: "geometry",
    sceneType: "triangle-area",
    params: {
      base: 6,
      height: 4
    }
  }
}
```

### 6.4 新增教学约束元数据

每道题至少补以下字段：

- `skillType`
  - `identify`
  - `direct_compute`
  - `inverse_reasoning`
  - `variant`
  - `application`
- `structureSignature`
  - 描述题型结构
- `valueSignature`
  - 描述核心数字组合
- `requiresVisual`
  - 标记该题是否必须有图

## 7. 渲染链改造

### 7.1 新的取图规则

新的 grade 5 取图顺序必须改为：

1. 当前 slide 自己的 `visual` / `visualSpec`
2. 当前 quiz question 自己的 `visual` / `visualSpec`
3. 无图则返回显式缺图状态

明确禁止：

- fallback 到 `lesson.visual`
- fallback 到上一题图
- fallback 到“当前知识点通用模板图”

### 7.2 renderer 统一消费题级 visual

`renderVisual()` 不再假设输入来自 lesson，而只关心当前题的 visual payload。

### 7.3 缺图必须开发态可见

当 `requiresVisual === true` 但当前题没有合法 visual 时：

- 测试必须失败
- 浏览器开发态必须显示明确缺图占位
- 不允许静默输出空白

## 8. 题链生成与选题约束

### 8.1 题链必须覆盖不同认知动作

同一知识点的题链至少覆盖 3 类不同 `skillType`。

### 8.2 禁止相邻镜像重复

相邻两题不得同时满足以下两项：

- `structureSignature` 相同
- `valueSignature` 相同

### 8.3 禁止同组数值正反算连续出现

例如：

- `长3 宽4 求面积`
- `面积12 长3 求宽`

不能作为紧邻两题出现，也不应作为该知识点题链的核心重复模式。

### 8.4 讲解题和练习题不能直接复制

讲解页中的例题 visual 和练习页中的题目 visual 不能只是同参数拷贝，至少要在数值、版式或问法上发生实质变化。

## 9. renderer 覆盖范围

本轮必须补齐并验证以下题级视觉能力：

- 三角形面积题
- 梯形面积题
- 平行四边形面积题
- 组合图形面积题
- 长方体 / 正方体表面积与体积相关图
- 三视图相关图
- 图形旋转题
- 折线统计图
- 集合图
- 方位 / 坐标 / 方程 / 过程类图示

每类 renderer 都必须支持“题目参数驱动”，不能只产出知识点样板图。

## 10. 测试策略

### 10.1 数据完整性测试

新增 grade 5 题级 visual integrity test，要求：

- `requiresVisual === true` 的题必须存在 `visual` 或 `visualSpec`
- 讲解题与测验题都纳入检查

### 10.2 题图一致性测试

针对参数化题目，断言：

- 题干抽取出的关键参数
- visual / visualSpec 中的参数

逐项一致。

### 10.3 反重复测试

对每个知识点题链断言：

- 相邻题不能同 `valueSignature`
- 相邻题不能同 `structureSignature`
- 不得出现连续镜像正反算

### 10.4 renderer 输出测试

对活跃 sceneType 逐项断言：

- 返回非空 markup
- 包含关键标签 / 标注
- 关键参数实际出现在输出中

### 10.5 浏览器验收

抽检时至少覆盖：

- 面积类
- 三视图 / 长方体类
- 旋转类
- 折线统计图类
- 集合类

浏览器验收不仅看“有图”，还要核对：

- 数字是否一致
- 图形结构是否对应
- 多题之间是否发生错误复用

## 11. 迁移策略

### 11.1 先修链路，再迁数据

顺序必须是：

1. 去掉 `lesson.visual` fallback
2. 引入题级 visual 读取规则
3. 为题级 visual 建立测试红线
4. 再分知识点迁移 questionBank 和 slides

否则只会继续出现“补了字段但仍然串图”。

### 11.2 先修高风险知识点

优先级：

1. 面积类（已被截图证明存在明显题图错配）
2. 三视图 / 长方体 / 正方体
3. 旋转
4. 折线统计图
5. 其他已有图但疑似复用的知识点

### 11.3 旧 audit 口径要升级

现有 audit 只统计 lesson 是否“有 visual / slideVisuals”，不足以支持新目标。

新的 audit 必须升级为：

- 题级 visual 覆盖率
- 题级 visual 缺口
- 题图一致性缺口
- 题链重复性缺口

## 12. 风险与边界

### 12.1 最大风险

现有 questionBank 数据主要是题目文本与答案，缺少结构化参数。

这意味着部分题级 visual 迁移需要先把题目改写为更结构化的数据，再稳定生成图。

### 12.2 可接受折中

短期允许：

- 一部分题使用显式 `visual`
- 另一部分题使用 `visualSpec`

但不允许：

- 缺图 fallback
- 图题不一致
- 同构重复题链继续进入主流程

## 13. 最终验收标准

本轮完成必须同时满足以下条件：

1. grade 5 所有 `requiresVisual` 的讲解题、练习题、测验题，100% 拥有题级 visual。
2. 不再存在 `lesson.visual` 驱动的正式课堂题图渲染路径。
3. 任意抽检一道题，图中参数与题干参数逐项一致。
4. 任意抽检一个知识点，`N` 道需要图的题对应 `N` 个题级图，而不是共享 1 张图。
5. 同一知识点题链不存在“同数字 + 同结构 + 正反算镜像”的重复训练模式。
6. 长方体 / 正方体、三视图、旋转、折线统计图等当前已暴露空白或缺图的知识点，浏览器验收全部通过。

## 14. 推荐后续实施拆分

建议后续实施计划分为 5 个子阶段：

1. 题级 visual 数据模型与取图链路改造
2. 题图一致性测试与反重复测试先落红线
3. 高风险知识点 renderer 补齐
4. grade 5 题库按知识点迁移为题级 visual
5. 浏览器逐类验收与 audit 口径升级
