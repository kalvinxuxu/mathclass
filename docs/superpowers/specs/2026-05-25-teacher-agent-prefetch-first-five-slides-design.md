# 前五页老师 Agent 预生成讲解设计

日期：2026-05-25

## 目标

解决当前知识点课堂中“只有开场是动态老师讲解，后续翻页后页面静态、老师 agent 不持续工作”的问题。

本次设计要求：

- 每个知识点开始讲解前，先为前五页完整生成动态老师讲解内容
- 前五页必须 100% 生成完成后，才允许正式开始课堂讲解
- 生成过程允许出现可接受的等待时间，但必须向用户显示真实的百分比进度
- 正式开讲后，前五页的页面内容、老师气泡内容、TTS 语音必须严格同步

## 已确认的产品决策

- 采用“预生成课堂讲解包”方案，而不是边讲边补
- 只覆盖每个知识点的前五页
- 必须等到 100% 完成后再开始，不允许第一页先播、后续再补
- 允许有缓存等待时间
- 必须增加百分比状态显示

## 现状判断

当前仓库里，老师 agent 和讲解语音分成两条链路：

- `open-explanation` 走 `voice.replay(pkg.narrationTimeline, lesson.id)`，属于 lesson 级主讲解链路
- `next-slide` / `prev-slide` 会调用 `updateTeacherSlide(...)`，但只把结果交给 `playTeacherSpeech(...)` 临时播报

这导致：

- 开场讲解属于主讲解链路
- 后续翻页虽然可能请求到新的老师文案，但没有进入同一个课堂讲解状态机
- TTS 只是补一句临时语音，而不是当前页的正式讲解内容
- 页面、teacher agent、TTS 没有形成稳定的一页一讲闭环

因此，本次设计不应继续在现有 `pkg.narrationTimeline` 上做补丁式拼接，而应增加一个“前五页讲解预生成包”层。

## 推荐方案

采用“前五页 teacher lesson package 预生成方案”：

- 用户点击“开始讲解”后，不立刻播放
- 前端先创建一个前五页讲解预生成任务
- 服务端为前五页逐页生成老师讲稿
- 服务端为前五页逐页生成对应 TTS 音频
- 所有五页都进入“可播放状态”后，整体进度到 100%
- 前端收到 ready 状态后，才正式进入第一页讲解

正式讲解阶段：

- 前五页不再调用临时 `playTeacherSpeech`
- 前五页统一播放预生成讲解包里的 narration 和 audio
- 页面切换、老师气泡、语音播放都以同一份页级讲解数据为准

### 选择理由

- 对“前五页每一页都要是动态讲解”的保障最强
- 可避免开讲后临时等待 agent / TTS 导致的讲解断裂
- 能把老师文案、语音、页面切换统一到一套页级状态中
- 非常适合后续做页级缓存、失败重试和进度可视化

## 用户流程

### 1. 用户点击开始讲解

- 当前 lesson 进入 `teacherPrep.preparing`
- 页面不立即播放讲解
- 页面显示准备状态面板和进度条

### 2. 系统预生成前五页讲解包

按页执行两类任务：

- 生成该页老师 narration
- 生成该页 narration 对应的 TTS 音频

生成范围固定为：

- `slides[0]` 到 `slides[4]`
- 如果某个知识点不足五页，则取 `min(5, slides.length)`

### 3. 页面显示百分比状态

页面展示：

- 总进度百分比
- 当前阶段
- 当前正在处理的页码

示例文案：

- `正在为老师准备前五页讲解... 68%`
- `当前阶段：第 4/5 页语音生成中`

### 4. 进度到 100%

- 所有目标页都进入“可播放状态”
- 前端切换 `teacherPrep.ready`
- 页面出现 `开始上课` 或直接自动进入第一页讲解

### 5. 正式讲解

- 第 1 页到第 5 页统一播放预生成讲解包
- 页面翻页时直接切换到下一页的预生成 narration / audio
- 不再临时向 agent 请求当前页讲解

## 范围

### 本次纳入

- 每个知识点前五页讲解预生成
- 前五页百分比进度展示
- 前五页 narration + TTS 页级同步播放
- 失败重试与可播放兜底

### 本次不纳入

- 第六页之后继续动态预生成
- 整节课全量预生成
- 学生打断问答主流程重构
- 问答插话与预生成讲解包合并成统一会话总线

## 系统结构

### 前端新增模块

#### 1. teacher prep state

新增 `teacherPrep` 状态，建议字段：

- `status`: `idle | preparing | ready | error`
- `percent`: `0-100`
- `phaseLabel`
- `currentSlide`
- `targetSlideCount`
- `jobId`
- `error`

职责：

- 驱动准备态 UI
- 记录当前预生成任务进度
- 决定何时允许正式开始讲解

#### 2. teacher lesson package state

新增页级讲解包状态，建议字段：

- `lessonId`
- `slides`

其中每页结构建议为：

- `slideIndex`
- `title`
- `narrationText`
- `audioUrl`
- `audioBackend`
- `status`: `pending | generating-narration | generating-audio | ready | fallback-ready | error`
- `usedFallbackNarration`
- `usedFallbackAudio`

职责：

- 承载前五页正式课堂讲解内容
- 作为页面、teacher bubble、TTS 三者的统一真值源

#### 3. teacher prep progress UI

新增准备态组件，职责：

- 显示当前百分比
- 显示当前阶段文案
- 显示当前页进度
- 在失败时提示重试

### 后端新增模块

#### 4. teacher lesson package job

新增服务端预生成任务模块，职责：

- 接收 lesson 与前五页上下文
- 顺序或有限并发生成前五页 narration
- 顺序或有限并发生成前五页 TTS
- 持续更新进度
- 返回完整 teacher lesson package

#### 5. teacher prep progress API

需要两类接口：

- `startTeacherLessonPrep`
- `getTeacherLessonPrepStatus`

必要时再加：

- `getTeacherLessonPackage`

## 状态机设计

### 前端准备态

- `idle`
- `preparing`
- `ready`
- `error`

转换关系：

- 点击开始讲解：`idle -> preparing`
- 任务完成：`preparing -> ready`
- 任务失败且不可恢复：`preparing -> error`
- 用户重试：`error -> preparing`

### 单页生成态

- `pending`
- `generating-narration`
- `generating-audio`
- `ready`
- `fallback-ready`
- `error`

说明：

- `ready` 表示 narration 与 TTS 均成功
- `fallback-ready` 表示该页虽有局部失败，但已经具备可播放讲解能力
- 只要所有目标页达到 `ready` 或 `fallback-ready`，整体即可算 100%

## 百分比设计

百分比必须反映真实工作进度，不做假动画。

建议总进度由两部分组成：

- narration 生成占 `50%`
- audio 生成占 `50%`

假设前五页共 5 页，则：

- 每页 narration 完成贡献 `10%`
- 每页 audio 完成贡献 `10%`

示例：

- 已完成 3 页 narration，2 页 audio
- 总进度 = `3 * 10 + 2 * 10 = 50%`

前端展示字段：

- `percent`
- `phaseLabel`
- `completedNarrationCount`
- `completedAudioCount`
- `targetSlideCount`

推荐阶段文案：

- `正在生成第 2/5 页讲解文案`
- `正在生成第 4/5 页讲解语音`
- `课堂讲解准备完成`

## 正式讲解播放规则

### 进入讲解

只有在 `teacherPrep.status === "ready"` 且 `percent === 100` 时，才允许进入正式讲解。

### 前五页讲解

前五页讲解一律使用 `teacher lesson package`：

- teacher 气泡显示 `narrationText`
- TTS 播放 `audioUrl`
- 页面 slideIndex 与当前页 narration 完全绑定

### 第六页之后

本次版本不改变第六页之后逻辑。

建议保留当前行为，后续再决定：

- 是否继续走旧 narrationTimeline
- 是否在后台继续预生成更多页

## 失败处理与兜底

### narration 失败

如果某页 agent narration 生成失败：

- 使用当前页 `slide.title + slide.body + slide.note` 组装 fallback narration
- 该页标记 `usedFallbackNarration = true`

### TTS 失败

如果某页 TTS 失败：

- 先自动重试一次
- 再失败时使用浏览器语音作为可播放兜底
- 该页标记 `usedFallbackAudio = true`

### 100% 的定义

100% 不要求“五页全部是完美成功”，而要求“五页全部达到可播放状态”。

即：

- narration 成功，或 narration fallback 成功
- audio 成功，或 audio fallback 可用

只要每页都满足上面条件，就可记为整体 ready。

## 与现有模块的关系

### `src/main.js`

需要调整：

- `open-explanation` 不再直接 `voice.replay(pkg.narrationTimeline, lesson.id)`
- 先进入 `teacherPrep.preparing`
- 轮询进度直到 100%
- 再进入第一页讲解

### `playTeacherSpeech`

需要收缩职责：

- 不再承担前五页正式课堂讲解
- 仅保留给插话问答、即时反馈、非主线播报

### `src/services/teacherAgent.js`

需要新增“批量页级预生成”能力，而不是只做单次 `updateSlide`

### `src/services/tts.js`

需要支持：

- 按页 narration 生成音频
- 记录页级生成结果
- 返回给 teacher lesson package

## 测试要求

至少覆盖以下场景：

1. 点击开始讲解后，进入 preparing，而不是立即播放
2. 百分比随 narration / audio 完成而递增
3. 未到 100% 时不能开始讲解
4. 到 100% 后才允许进入第一页
5. 前五页翻页时显示的 teacher narration 与该页绑定
6. 前五页翻页时播放的 audio 与该页绑定
7. narration 失败时 fallback narration 仍能让该页进入可播放状态
8. audio 失败时 fallback audio 仍能让该页进入可播放状态
9. 任一页未就绪时，总状态不能为 ready

## 分阶段实施建议

### Phase 1

- 建立 teacher prep job
- 建立进度接口
- 建立前端准备态和百分比展示

### Phase 2

- 建立 teacher lesson package
- 前五页正式改为使用预生成 narration / audio

### Phase 3

- 加入 narration / TTS 失败重试与 fallback-ready
- 增加错误态与重试入口

## 验收标准

- 用户进入任意知识点后，点击开始讲解，不会立即开讲，而是先看到准备进度
- 前五页必须全部完成预生成，进度达到 100%，才允许开始
- 开讲后，前五页每一页都能听到与当前页教学内容对应的老师动态讲解
- 前五页不再出现“只有开场动态，后续静态”的体验
- 百分比能真实反映进度，不出现假完成或卡住不解释
