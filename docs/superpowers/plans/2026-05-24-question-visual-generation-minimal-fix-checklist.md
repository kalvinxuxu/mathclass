# Question Visual Generation 最小修复清单

日期：2026-05-24

目的：基于 `C:\Users\kalvi\Downloads\几何图形生成优化方案.md` 与当前仓库实现现状，整理一份“还差什么”的最小修复清单。

原则：
- 只修影响正确性的最小缺口
- 不重做整套架构
- 先修“会画错 / 会复用默认值 / 测不出来”的问题

## 当前结论

当前状态不是“未开始”，而是：

- 题级 visual 主链路已打通
- quiz 阶段已能优先读取 `question.visualSpec`
- 部分知识点已支持规则推断和 renderer 输出

但按优化方案的严格口径，仍缺 5 类关键项，其中前 3 类应优先修复。

## P0 必修

### 1. 修正 rotation 参数字段不一致

问题：

- 题库里多处 `rotation-diagram` 使用 `rotationAngle`
- renderer 读取的是 `angle`
- 结果：非 90 度旋转题可能被错误渲染成默认 90 度

涉及文件：

- [src/data/mathCourse.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/data/mathCourse.js:3414)
- [src/utils/visualEngines/geometry.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/utils/visualEngines/geometry.js:129)

最小修法：

- 让 `rotation-diagram` renderer 同时兼容 `angle` 和 `rotationAngle`
- 统一优先级：优先显式字段，其次默认值

验收：

- `60° / 90° / 120°` 题分别渲染出对应角度
- 不再全部落到默认 `90°`

### 2. 修正 viewing 推断结果结构

问题：

- `buildViewingVisual()` 返回的是 `params: { length, width, height }`
- `cuboid-three-view` renderer 读取的是 `params.cuboid.length/width/height`
- 结果：推断路径下会回退成 renderer 默认尺寸，而不是题目尺寸

涉及文件：

- [src/utils/questionVisualInference.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/utils/questionVisualInference.js:198)
- [src/utils/visualEngines/geometry.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/utils/visualEngines/geometry.js:63)

最小修法：

- 把推断结果改成：
  - `params: { cuboid: { length, width, height }, views: [...] }`
- 如果暂时推不出 `views`，至少保证尺寸结构正确

验收：

- viewing 类题目渲染出的三视图尺寸与题干一致
- 不再 silently 使用默认 `4/3/2`

### 3. 加入“推断失败不渲染”的降级机制

问题：

- 当前多个推断器在提取不到数字时直接使用默认值
- 这与优化方案“低置信度不渲染，避免错误输出”相违背

典型位置：

- [src/utils/questionVisualInference.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/utils/questionVisualInference.js:7)

最小修法：

- 先不引入完整 `confidence` 体系
- 只做最小等价实现：
  - 结构化题提取不到关键数字时返回 `null`
  - quiz 阶段不展示 visual，而不是展示默认图

建议优先覆盖：

- `parallelogram-area-*`
- `cuboid-cube-surface-area-*`
- `cuboid-cube-volume-*`
- `viewing-*`
- `rotation-*`
- `line-chart-*`
- `probability-*`

验收：

- 题干缺关键参数时页面不出错
- 不再出现“题目没给数，但图上自己冒出默认数值”

## P1 应补

### 4. 加入数字一致性校验

问题：

- 外部方案要求“图中参数必须来自题干数字”
- 当前仓库没有统一的 `validateSpecConsistency()` 或等价逻辑

现状风险：

- 即使已有 `visualSpec`
- 或规则推断成功
- 仍可能出现题干数字与图中数字不一致但未被拦截

最小修法：

- 在 `resolveQuestionVisual()` 后、renderer 前增加一层轻量校验
- 先只校验数值型 params
- 校验失败则返回 `null`

优先覆盖的 sceneType：

- `parallelogram-area-cut`
- `triangle-area-cut`
- `trapezoid-area-cut`
- `cuboid`
- `cube-surface-area`
- `cuboid-three-view`
- `line-chart-basic`

验收：

- 题干中不存在的数字不能出现在图里
- 校验失败时不渲染

### 5. 修正现有“参数一致性测试”失效问题

问题：

- 当前测试在检查 `triangle-area`
- 实际数据使用的是 `triangle-area-cut`
- 导致测试逻辑基本没有覆盖到目标题目

涉及文件：

- [tests/visual-integrity.test.mjs](/c:/Users/kalvi/Documents/claude%20application/math-classroom/tests/visual-integrity.test.mjs:268)

最小修法：

- 把场景名对齐到真实数据
- 补 1 组真正会失败的反例保护

验收：

- 测试能命中真实题库数据
- 故意制造参数不一致时测试会失败

## P2 可后补

### 6. 统一 visualSpec 契约

问题：

- 外部方案希望统一成 `type / params / confidence / reason`
- 当前仓库仍以 `domain / sceneType / params` 为主

说明：

- 这不是当前最小修复必须项
- 但后续若继续扩展更多题型，统一协议会降低维护成本

建议：

- 先保持兼容现有结构
- 后续再考虑增加一层 normalize，把旧结构转成统一 spec

### 7. 补“同 lesson 不同题不能复用同一组图参数”的自动检查

问题：

- 外部方案强调“多题同图”风险
- 当前主要依赖题级 visual 和个别测试，缺少系统化防回归

最小修法：

- 针对高风险 lesson 增加测试：
  - 题目 prompt 中的关键数字组合
  - 与 `visualSpec.params` 的关键数字组合
  - 不应大面积重复

说明：

- 这是防回归增强项
- 不应阻塞 P0/P1

## 建议执行顺序

1. 修 `rotationAngle -> angle` 兼容
2. 修 viewing 推断结构
3. 去掉推断失败时的默认图兜底
4. 加数字一致性校验
5. 修正失效测试并补回归测试

## 完成标准

满足以下条件即可认为“按这份方案的最小落地版已完成”：

- 旋转题不会因字段不一致画错角度
- viewing 题不会因结构不一致吃默认尺寸
- 关键题型提取失败时不再画默认图
- 图中数值与题干数值存在基础一致性校验
- 测试能真实覆盖参数一致性，而不是空跑

## 本清单不包含

- 浏览器交互问题
- 练一练卡住
- prev-slide 事件
- 自动语音链路

这些属于运行时问题，不属于本次“按优化方案补齐图形生成正确性”的最小范围。
