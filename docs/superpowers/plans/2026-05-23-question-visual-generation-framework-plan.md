# Grade 5 题目级图表生成框架实施计划

日期：2026-05-23  
范围：围绕 grade 5 的几何图形、集合、坐标、折线图/统计类题目，建立“题目文本 -> visualSpec -> renderer -> 页面展示”的统一题级图表生成框架。

## 目标

这次先不追求一次性补完所有题库，而是先把稳定骨架搭好：

1. 题目进入 quiz 阶段时，优先读取题目自己的 `visualSpec`
2. 如果题目没有显式 `visualSpec`，则按知识点规则推断结构化 `visualSpec`
3. `visualSpec` 进入对应 renderer 后能稳定输出 SVG/图表
4. 代表性知识点先跑通，后续 lesson 迁移都复用同一套框架

## 已完成的框架工作

### 1. 题目级 visual 推断入口

新增：

- [src/utils/questionVisualInference.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\questionVisualInference.js)

职责：

- 作为题目级 visual 的规则注册表
- 按 `question.id` 前缀分发到具体推断器
- 输出统一的 `visualSpec`

当前已接入的规则：

- `parallelogram-area-*`
- `set-concept-*`
- `coordinate-position-*`
- `cuboid-cube-surface-area-*`
- `cuboid-cube-volume-*`
- `probability-concept-*`
- `probability-expression-*`
- `rotation-*`
- `viewing-front-side-*`
- `viewing-three-view-*`
- `line-chart-*`

### 2. 题目 visual 解析主链接入

更新：

- [src/utils/questionVisual.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\questionVisual.js)

当前顺序：

1. `question.visual`
2. `question.visualSpec`
3. `inferQuestionVisual(question)`

这意味着后续补课时，可以：

- 继续手工写 `visualSpec`
- 或只给出结构化题干，走规则化推断

### 3. renderer 缺口补齐

更新：

- [src/utils/visualEngines/geometry.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\visualEngines\geometry.js)
- [src/utils/visualEngines/set.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\visualEngines\set.js)

已补内容：

- `geometry / cuboid`
  - 解决“数据里有 cuboid，但 renderer 返回空白”的问题
- `set / overlapLabel`
  - 支持在集合图中心显示重叠人数

## 当前已验证通过的代表场景

新增测试：

- [tests/question-visual-resolution.test.mjs](C:\Users\kalvi\Documents\claude application\math-classroom\tests\question-visual-resolution.test.mjs)

已通过的代表问题：

1. 平行四边形题干中的底、高可推断成 `parallelogram-area-cut`
2. 集合题中的两个集合人数和重叠人数可推断成 `venn-two-groups`
3. 数对题中的坐标可推断成 `coordinate-grid-basic`
4. 长方体表面积公式题即使没有显式 `visualSpec` 也可得到 `cuboid`
5. 长方体体积公式题即使没有显式 `visualSpec` 也可得到 `cuboid`

## 仍待完成

### Phase 1：规则覆盖收口

以下 lesson 已经接入题目级 visual 推断规则，但仍需做浏览器级验收和规则精修：

- `probability-concept`
- `probability-expression`
- `rotation`
- `viewing-front-side`
- `viewing-three-view`
- `line-chart-reading`
- `line-chart-application`
- `set-concept` 的更复杂三集合 / 逆向题

说明：

- `line-chart-*` 现在已经完成统一化收口，后续重点转为浏览器验收
- `probability-*` 已接入 `probability-balls / probability-spinner`，后续重点是补代表性测试和页面验收

### Phase 2：补全 renderer 能力

需要继续补的 renderer：

- `coordinate-route`
- `cuboid-surface-area-focused`
- `cuboid-volume-focused`
- `rotation-diagram` 的更多图形类型

当前已完成：

- `probability-balls`
- `probability-spinner`
- `geometry / cuboid`
- `set / overlapLabel`
- `lineChart / line-chart-reading`

### Phase 3：把高风险 lesson 从 lesson 级图迁到题级图

优先顺序：

1. `parallelogram-area`
2. `set-concept`
3. `coordinate-position`
4. `probability-concept`
5. `cuboid-cube-surface-area`
6. `cuboid-cube-volume`
7. `rotation`

当前状态说明：

- `parallelogram-area / set-concept / coordinate-position / cuboid-cube-surface-area / cuboid-cube-volume` 已有可用框架路径
- `probability-* / line-chart-* / viewing-* / rotation` 已接入推断规则，但还未全部完成浏览器侧逐课验收

迁移标准：

- 一道题需要图，就必须能从题目本身解析出题级 `visualSpec`
- 不再依赖 `lesson.visual` 作为 quiz 阶段回退

### Phase 4：加入题图一致性校验

新增测试应覆盖：

- 题干中的数字必须出现在 `visualSpec.params`
- 题目没有显式 visual 时，推断结果不能为空
- renderer 输出不能是空字符串
- 同一 lesson 中不同题不能复用同一组数字和同一视觉结构

### Phase 5：浏览器验收

必须逐课验证这些页面：

- 平行四边形面积
- 集合
- 用数对表示位置
- 长方体和正方体表面积
- 长方体和正方体体积
- 折线统计图读取
- 折线统计图应用

验收口径：

- quiz 阶段题干上方必须出现对应图/表
- 图中数字必须和题干一致
- 不允许空白 visual 容器
- 不允许多道题共用同一张静态图
- 不允许 `练一练` / `quiz` 阶段明明有题目级 visual 却未显示

## 当前验证结果

本轮已跑通过：

- `tests/question-visual-resolution.test.mjs` `5/5`
- `tests/visual-engines.test.mjs`
- `tests/visual-lesson-flow.test.mjs`

合计 `41/41` 通过。

**框架层已完成。** inference → renderer → 页面展示的主链路已全线打通，probability 和 lineChart 均已接入并验证可渲染。

**剩余全是运行时问题**，不在本框架范围内，详见"下一步重点"。

## 本轮涉及文件

- [src/utils/questionVisualInference.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\questionVisualInference.js)
- [src/utils/questionVisual.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\questionVisual.js)
- [src/utils/visualEngines/geometry.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\visualEngines\geometry.js)
- [src/utils/visualEngines/set.js](C:\Users\kalvi\Documents\claude application\math-classroom\src\utils\visualEngines\set.js)
- [tests/question-visual-resolution.test.mjs](C:\Users\kalvi\Documents\claude application\math-classroom\tests\question-visual-resolution.test.mjs)

## 下一步重点：运行时问题收口

框架主干已通。**下一轮不再碰 inference/renderer 逻辑**，集中火力修三个运行时断层，然后做浏览器逐课验收。

### 1. 练一练卡住

表现：进入练一练阶段后点击无响应，无法流转到下一阶段。

可能原因：
- 练一练的 phase 状态机没有正确设置
- interaction 组件的事件处理器没有绑定
- 点击后的状态更新没有触发页面刷新

需要：断点调试 + 事件流追踪，找出在哪个环节卡住。

### 2. prev-slide 没有事件处理

表现：点击"上一张"幻灯片按钮没有反应。

需要：
- 检查 prev-slide 按钮的 click handler 是否在 main.js 中正确绑定
- 如果使用了事件委托，确认父容器没有阻止冒泡
- 确认 slideIndex 在 prev 操作后有正确递减并触发重渲染

### 3. 自动语音没接成全流程

表现：课堂自动播放时，语音讲解没有触发，或在某个 phase 后中断。

需要：
- 确认 TTS 触发点覆盖了所有 phase（slides → interact → quiz → summary）
- 检查 phase 切换时语音状态是否正确重置
- 确认语音与画面同步机制是否工作（可能是音频与 slide 动画错位）

### 4. 浏览器逐课验收

以上三项修完后，按以下清单逐课打开浏览器验证：

- [x] 平行四边形面积（lesson 级 visual 正常，quiz 图显示底6高4，prev/next slide 响应正常，练一练→quiz 流转正常）✅ 2026-05-23
- [x] 集合（venn 图正常渲染，重叠人数显示正常，slides→interact→quiz 流转正常）✅ 2026-05-23
- [ ] 用数对表示位置（坐标点是否正确标注）
- [ ] 长方体和正方体表面积（公式题是否出图）
- [ ] 长方体和正方体体积（公式题是否出图）
- [ ] 折线统计图读取（图表是否渲染）
- [ ] 折线统计图应用（图表是否渲染）
- [ ] probability-concept（摸球图是否显示）
- [ ] probability-expression（ spinner 是否显示）
- [ ] rotation（旋转图是否显示）

验收标准：
- quiz 阶段题干上方必须出现对应图/表
- 图中数字必须和题干一致
- 不允许空白 visual 容器
- 不允许练一练阶段卡住无法继续
- prev-slide 和 next-slide 都必须响应
- 自动语音全程不断链
