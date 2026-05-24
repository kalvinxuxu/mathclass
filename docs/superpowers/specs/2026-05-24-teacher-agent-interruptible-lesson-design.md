# 可打断老师 Agent 课堂设计

日期：2026-05-24

## 目标

在每个知识点打开时，启动一个真实大模型老师 agent，完成三件事：

- 负责围绕当前知识点主动讲解
- 支持学生点击打断，并在“继续听 / 我要提问”之间切换
- 以一个可爱的轻量伪 3D 老师头像承载讲解、倾听、思考、反馈等状态

本次设计优先追求最小集成，不重写现有课堂主流程。

## 已确认的产品决策

- 老师为真实后端大模型 agent，不是纯前端假数据
- 回答范围允许开放延展，像真实老师一样补充例子、类比和拓展
- 学生打断后，先出现“继续听 / 我要提问”两个按钮
- 老师头像先做轻量版伪 3D 动态头像，不做重型 3D/骨骼方案

## 现状判断

当前仓库已经具备以下基础：

- lesson 打开与知识点跳转流程已存在
- 讲解 phase 已存在，包含 `introducing`、`explaining`、`interacting`
- 老师面板、AI 讲解页、语音播放控制已存在

因此本需求不应重做 lesson flow，而应在现有讲解流程旁增加一层“teacher session + interrupt + ask”能力。

## 推荐方案

采用“轻集成 sidecar 方案”：

- 保留现有 `open-explanation -> explaining/interacting` 的课堂主状态
- 新增独立 `teacher session state`
- 知识点打开时创建老师会话
- 老师会话负责生成讲解、处理打断、回答提问、引导回主线
- 前端继续复用现有讲解区与语音能力，不让 agent 直接接管整个课堂状态机

### 选择理由

- 改动范围最小
- 与现有 `src/main.js` 中的讲解/语音结构兼容
- 第一版即可上线“真实老师陪伴感”
- 后续可平滑扩展为更强的会话驱动模型

## 用户流程

### 1. 打开知识点

- 用户点击知识点
- 页面进入当前 lesson
- 前端创建 `teacher session`
- 后端根据当前 lesson、slide、题目、历史进度生成开场讲解
- 老师头像进入 `speaking` 状态

### 2. 老师主动讲解

- 老师围绕当前知识点给出自然化讲解
- 可结合当前 slide、当前 visual、当前题目目标组织语言
- 讲解文案显示在老师面板/AI 讲解区
- 如有语音能力，可同步播放讲解

### 3. 学生打断

- 学生点击老师头像本体或“打断”按钮
- 当前讲解暂停
- 老师头像切换到 `idle` 或 `listening`
- 页面出现两个选择：
  - `继续听`
  - `我要提问`

### 4. 学生提问

- 学生点击 `我要提问`
- 展开提问输入区
- 第一版支持文字提问
- 后续可扩展语音提问
- 提问时附带当前课堂上下文发送到老师 agent

### 5. 老师回答与回桥

- agent 给出回答
- 回答可以适度延展，但要与当前知识点保持关联
- 回答末尾补一个“回桥句”，把学生带回当前 lesson 主线
- 页面给出 `继续主线讲解` 按钮

### 6. 恢复课堂主线

- 用户点击 `继续听` 或 `继续主线讲解`
- teacher session 恢复到上次讲解锚点
- 继续当前 slide 或当前知识点讲解

## 系统结构

### 前端新增模块

#### 1. teacher-agent client

职责：

- 收集当前 `lesson`、`slide`、`question`、`progress`、`messages`
- 调用后端老师 agent 接口
- 处理开场讲解、追问回复、恢复桥接文案

#### 2. teacher session state

建议字段：

- `sessionId`
- `mode`
- `status`
- `isInterrupted`
- `messages`
- `pendingQuestion`
- `resumeTargetSlide`
- `teacherMood`
- `lastLessonId`
- `lastKnowledgePointId`

其中：

- `mode` 可取：`narrating`、`interrupted`、`asking`、`answering`、`resume-ready`
- `status` 可取：`idle`、`loading`、`ready`、`error`
- `teacherMood` 可取：`idle`、`speaking`、`listening`、`thinking`、`happy-feedback`

#### 3. teacher panel UI

职责：

- 展示老师头像
- 展示当前老师讲解/回答
- 承载“打断 / 继续听 / 我要提问 / 继续主线讲解”
- 显示建议追问
- 显示错误与降级状态

### 后端新增模块

#### 4. teacher agent backend

第一版只提供两类接口：

- `startLessonTeacherSession`
- `askLessonTeacher`

### 推荐接口契约

#### `startLessonTeacherSession`

输入：

- `lessonId`
- `knowledgePointId`
- `lessonTitle`
- `lessonFocus`
- `currentSlide`
- `slides`
- `currentQuestion`
- `studentProgress`
- `learnMode`

输出：

- `sessionId`
- `openingNarration`
- `suggestedPrompts`
- `tone`
- `avatarState`
- `resumeAnchor`

#### `askLessonTeacher`

输入：

- `sessionId`
- `lessonContext`
- `question`
- `messages`
- `resumeAnchor`

输出：

- `answer`
- `followUp`
- `shouldResumeLesson`
- `resumeBridgeText`
- `avatarState`

## 与现有课堂状态的关系

本方案不替换现有 lesson phase，只做并行增强：

- lesson phase 仍控制课堂主流程
- teacher session 只负责老师陪伴层
- `open-explanation` 仍是课堂入口
- `voice.replay()` 可继续使用
- 若后续接入服务端 TTS，可把 agent 文案转成音频后再交给现有播放层

关键原则：

- agent 第一版不直接决定下一题、判题或 lesson 跳转
- agent 只负责讲解、回答、反馈、回桥
- 课堂主流转仍由现有状态机控制

## 头像设计

### 目标

做一个“可爱、轻量、稳定”的老师头像，营造真实陪伴感。

### 技术路线

采用纯前端 DOM + CSS 分层伪 3D 实现：

- 圆润脸型
- 发型层
- 眼睛层
- 嘴巴层
- 脸颊层
- 高光层
- 底部阴影层

通过以下方式制造体积感：

- 渐变与高光
- 轻透视 `transform`
- 分层位移
- 呼吸动画
- 眨眼动画
- 点头动画
- 嘴巴开合

### 头像状态

- `idle`
  - 轻微呼吸
  - 偶尔眨眼
- `speaking`
  - 嘴巴开合
  - 轻点头
  - 声波条可视化
- `listening`
  - 轻前倾
  - 目光聚焦
- `thinking`
  - 短暂停顿
  - 小星点或轻旋转提示
- `happy-feedback`
  - 微笑
  - 脸颊提亮
  - 轻微晃动

### 不纳入第一版

- WebGL 重型 3D
- Live2D / VTuber 骨骼
- 精准实时口型同步
- 全身角色
- 多角色系统

## 页面行为

- 老师头像在 lesson 打开后常驻讲解区
- 点击头像等同于点击“打断”
- 打断后浮出两个主按钮：`继续听`、`我要提问`
- 提问模式下显示对话气泡式回答区，而不是只有 narration list
- 回答结束后显式出现 `继续主线讲解`
- 学生长时间停留在提问态时，可做轻提醒，引导回课堂主线

## 提示词与回答边界

老师 agent 的系统目标：

- 角色是温柔、鼓励式、小学数学老师
- 优先讲懂当前知识点
- 允许举例、类比、拓展
- 不脱离当前 lesson 太远
- 每次回答尽量以“回桥句”收尾，帮助回到当前课堂内容

第一版上下文来源：

- 当前 lesson 元数据
- 当前 slide 内容
- 当前 visual/题目
- 学生最近一次提问
- 当前 lesson 中的会话历史

## 降级策略

如果老师 agent 接口失败：

- 不阻塞课堂主流程
- 页面回退到现有静态讲解 + 现有语音按钮
- 老师面板显示“老师正在整理思路，我们先继续这页内容”

如果回答超时：

- 保留学生问题
- 显示重试按钮
- 允许直接返回课堂主线

如果用户连续频繁打断：

- 不报错
- 始终允许回到 `继续听 / 我要提问`

## 风险

### 1. 开放式回答过度发散

缓解：

- 后端提示词强制要求“围绕当前知识点，并以回桥句结束”

### 2. agent 与当前 slide 脱节

缓解：

- 每次请求都带当前 `lessonId`、`slideIndex`、`slide.body`、`slide.note`

### 3. 前端状态互相污染

缓解：

- teacher session 独立于现有 lesson state
- 不直接改 lesson phase 迁移逻辑

### 4. 头像实现过重

缓解：

- 第一版只用 DOM + CSS
- 不引入新重依赖

## 验收标准

### 功能验收

- 每个知识点打开时，老师 agent 会自动开始讲解
- 用户可以在讲解中点击打断
- 打断后会出现 `继续听 / 我要提问`
- 用户提问后，老师能结合当前知识点作答
- 作答后能通过 `继续主线讲解` 回到当前课堂主线
- 页面始终有可爱的动态老师头像

### 体验验收

- 头像在 `idle/speaking/listening/thinking` 间切换自然
- 打断与恢复不造成页面跳乱
- agent 失败时课堂仍可继续

### 技术验收

- 不重写现有 lesson 主状态机
- 第一版主要改动集中在老师面板、AI 讲解区、teacher client、后端 agent 接口
- 第一版不新增重型渲染依赖

## 实施边界

本设计包含：

- 老师会话创建
- 打断与提问 UI
- 后端老师 agent 接口
- 轻量伪 3D 老师头像

本设计暂不包含：

- 语音提问识别
- 实时情感识别
- 自动判题讲评重构
- 多老师角色系统
- 重型 3D 动画引擎

## 后续实施建议

分三步推进：

1. 先接 teacher session + 后端 agent + 打断/提问流程
2. 再把老师回答接入现有语音/TTS
3. 最后细化头像状态与动效表现
