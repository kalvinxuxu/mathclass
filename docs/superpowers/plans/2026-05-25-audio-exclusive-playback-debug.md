# 音频互斥播放 Debug 记录

日期：2026-05-25

## 问题描述

当前课堂在翻页时，新的页面 TTS 会和旧页面 TTS 重叠播放，造成学生同时听到两段讲解，难以分辨当前应该听哪一页。

该问题主要出现在前五页老师预生成讲解接入之后：

- 页面切换会触发新的页级 narration / audio 播放
- 旧页面播放链路没有被完整停止
- 新旧音频实例缺少互斥控制

## 复现路径

稳定复现方式：

1. 打开任意知识点
2. 等待前五页 `teacherPrep` 到 100%
3. 开始第一页老师讲解
4. 在第一页音频尚未结束时，点击“下一页”或“上一页”
5. 观察到旧页面语音未停止，新页面语音同时开始播放

## 代码证据

### 1. 预生成音频播放是独立 `Audio` 实例

[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:68)

```js
async function playPreparedAudioUrl(audioUrl) {
  if (!audioUrl) return;
  try {
    const audio = new Audio(audioUrl);
    await audio.play();
  } catch {
    // fallback - ignore if audio playback fails
  }
}
```

问题点：

- 每次调用都会新建一个 `Audio`
- 没有保存全局引用
- 没有 `pause()` / `cancel()` / token 校验
- 翻页时无法停止上一页的预生成音频

### 2. 翻页前只会停止 `voice` 主链路，不会停止预生成音频链路

[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:2096)
[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:2147)

```js
if (state.voiceStatus === "speaking" || state.voiceStatus === "paused") {
  void voice.seek(pkg.narrationTimeline, lesson.id, prevIndex);
}
```

```js
if (state.voiceStatus === "speaking" || state.voiceStatus === "paused") {
  void voice.seek(pkg.narrationTimeline, lesson.id, nextIndex);
}
```

问题点：

- 这里只处理了 `voice` 播放器
- 但前五页预生成音频走的是 `playPreparedAudioUrl(...)`
- 所以翻页时旧的预生成 `Audio` 不会被取消

### 3. 第一页与后续页存在多条播放链路并存

[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:277)
[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:279)
[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:2110)
[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:2161)

当前可能同时存在的播放入口：

- `playPreparedAudioUrl(preparedAudio)`
- `playTeacherSpeech(preparedNarration)`
- `voice.replay(...)`
- `voice.seek(...)`

问题点：

- 课堂没有“唯一当前音频源”的概念
- 页级预生成音频、临时 teacher speech、legacy narration player 三条链路可以并行存在
- 任何一条异步晚返回，都可能把旧页面声音拉起来

### 4. `playTeacherSpeech` 也会创建新的独立音频实例

[src/main.js](/c:/Users/kalvi/Documents/claude%20application/math-classroom/src/main.js:2908)

```js
export async function playTeacherSpeech(text) {
  ...
  if (response.ok && data.audioUrl && typeof globalThis.Audio === "function") {
    const audio = new Audio(data.audioUrl);
    await audio.play();
    return true;
  }
  ...
}
```

问题点：

- 和 `playPreparedAudioUrl` 一样，新的 `Audio` 实例没有统一注册
- 翻页时没有被统一取消
- 如果第一页 fallback 走 `playTeacherSpeech`，也会和后续播放重叠

## 根因判断

根因不是“翻页没触发”，而是“项目里存在多条并行播放链路，但没有统一的互斥控制器”。

更具体地说：

1. 预生成 slide audio 不属于 `voice` 播放器体系
2. 临时 teacher speech 也不属于 `voice` 播放器体系
3. 翻页时只取消了 `voice`，没有取消另外两类音频
4. 没有全局 playback token，旧请求晚完成时仍可能继续播放

所以这是一个“播放所有权”问题，而不是单纯的 `pause()` 漏写问题。

## 正确修复目标

必须建立“课堂任意时刻只有一个讲解音频实例在播放”的硬约束。

目标定义：

- 翻页时，旧页面所有讲解音频必须立即失效
- 新页面只有在成为当前页后，才允许启动自己的播放
- 任何旧页面异步晚到的音频，都不能再发声

## 推荐修复方案

采用统一的“讲解播放控制器”方案，而不是在各处零散补 `pause()`。

### 方案核心

新增一个全局播放控制器，统一管理三类播放：

- `voice.replay / voice.seek`
- `playPreparedAudioUrl`
- `playTeacherSpeech`

控制器应具备：

- `stopAllLessonAudio()`
- `startPreparedAudio(audioUrl, token)`
- `startTeacherSpeech(text, token)`
- `nextPlaybackToken()`
- `isTokenCurrent(token)`

### 关键规则

#### 1. 翻页先停再播

所有会触发讲解切换的动作，在开始新播放前必须先执行：

```js
stopAllLessonAudio();
const token = nextPlaybackToken();
```

然后才允许新页面尝试播放。

#### 2. 所有播放都要挂 token

无论是：

- 预生成 audio
- teacher speech fallback
- legacy voice replay

都必须在播放前校验：

```js
if (!isTokenCurrent(token)) return;
```

这样旧页面的异步返回即使晚到，也不会再出声。

#### 3. `playPreparedAudioUrl` 不能再是裸 `new Audio(...)`

需要把当前音频实例保存到共享状态，例如：

- `activeLessonAudio`

并支持：

- `pause`
- `src = ""`
- `null out`

#### 4. `playTeacherSpeech` 也必须接入同一控制器

否则第一页 fallback 仍会绕开互斥逻辑。

## 最小改动路径

建议按下面顺序修：

### Phase 1

新增课堂级共享音频引用：

- `let activePreparedAudio = null`
- `let lessonPlaybackToken = 0`

### Phase 2

新增 helper：

- `stopLessonAudioPlayback()`
- `claimLessonPlaybackToken()`
- `isLessonPlaybackTokenCurrent(token)`

### Phase 3

改造 `playPreparedAudioUrl(audioUrl)`：

- 播放前先 `stopLessonAudioPlayback()`
- 创建新 token
- 仅当前 token 有效时才允许继续播放
- 把当前 `Audio` 保存到 `activePreparedAudio`

### Phase 4

改造 `playTeacherSpeech(text)`：

- 增加可选参数：`{ exclusiveLessonPlayback: true }`
- 若是课堂 slide 讲解 fallback，则接入同一 token 体系
- 若是打断问答等非课堂主讲解，可后续再区分策略

### Phase 5

在以下入口统一先停旧音频：

- `open-explanation`
- `prev-slide`
- `next-slide`
- `finish-slides`
- `interrupt-teacher`
- `back-to-home`
- `next-lesson`

## 验收标准

修复完成后，以下场景必须成立：

1. 第 1 页语音播放中点击“下一页”，第 1 页音频立刻停止，第 2 页音频单独播放
2. 第 2 页语音播放中点击“上一页”，第 2 页音频立刻停止，第 1 页音频单独播放
3. 第 1 页 fallback 走 `playTeacherSpeech` 时，翻页后不会和第 2 页语音重叠
4. 连续快速翻页时，只允许最后一次停留页发声
5. 任意时刻课堂里只存在一个活跃讲解音频实例

## 建议测试补充

需要新增或扩展测试覆盖：

- 翻页前调用互斥停止函数
- 快速连续切页时旧 token 失效
- `playPreparedAudioUrl` 播放时保留可取消引用
- `playTeacherSpeech` 课堂 fallback 模式接入互斥控制

## 当前结论

这个问题已经完成根因定位：

- 不是单个函数 bug
- 是“多播放链路 + 无统一音频所有权”的结构问题

因此修复应围绕“统一课堂讲解播放控制器”展开，而不是在某一处单独补 `pause()`。
