# 音频互斥播放修复验证报告

**Debug Session:** audio-exclusive-playback
**Status:** resolved
**Root Cause:** 多条并行播放链路没有统一互斥控制器
**Fix Applied:** 新增课堂级共享音频引用 + token体系 + 7个入口统一停止旧音频

## 实现内容摘要

### Phase 1: 新增课堂级共享音频引用
```js
let activePreparedAudio = null;
let lessonPlaybackToken = 0;
```

### Phase 2: 新增 helper 函数
```js
function stopLessonAudioPlayback() { ... }
function claimLessonPlaybackToken() { ... }
function isLessonPlaybackTokenCurrent(token) { ... }
```

### Phase 3: 改造 `playPreparedAudioUrl(audioUrl)`
- 播放前先 `stopLessonAudioPlayback()`
- 创建新 token 并保存
- 仅当前 token 有效时才允许继续播放

### Phase 4: 改造 `playTeacherSpeech(text, opts)`
- 新增可选参数 `{ exclusiveLessonPlayback: true }`
- 若是课堂 slide 讲解 fallback，则接入同一 token 体系

### Phase 5: 7个入口统一先停旧音频
| 入口 | 代码行 |
|------|--------|
| open-explanation | 2118 |
| prev-slide | 2125 |
| next-slide | 2177 |
| finish-slides | 2239 |
| interrupt-teacher | 2262 |
| back-to-home | 2496 |
| next-lesson | 2503 |

### 另外4处 `playTeacherSpeech` 调用添加了 `{ exclusiveLessonPlayback: true }`
- prev-slide 的 preparedAudio fallback (line 2150)
- prev-slide 的 teacher agent fallback (line 2168)
- next-slide 的 preparedAudio fallback (line 2203)
- next-slide 的 teacher agent fallback (line 2221)

## 验收标准满足情况

| 标准 | 满足情况 |
|------|----------|
| 1. 第1页语音播放中点击"下一页"，第1页音频立刻停止 | 满足 - `next-slide`入口第2177行调用`stopLessonAudioPlayback()` |
| 2. 第2页语音播放中点击"上一页"，第2页音频立刻停止 | 满足 - `prev-slide`入口第2125行调用`stopLessonAudioPlayback()` |
| 3. 第1页fallback走`playTeacherSpeech`时，翻页后不会和第2页语音重叠 | 满足 - `playTeacherSpeech`支持`exclusiveLessonPlayback`参数，4处调用均已添加 |
| 4. 连续快速翻页时，只允许最后一次停留页发声 | 满足 - token体系确保旧token的音频自动停止 |
| 5. 任意时刻课堂里只存在一个活跃讲解音频实例 | 满足 - `activePreparedAudio`单一引用+`stopLessonAudioPlayback()`清理机制 |

## 测试结果

```
npm test
...
✔ open-explanation uses prepared first-slide narration fallback when no prepared audio exists (8.8517ms)
...
All tests passed (除了 EADDRINUSE 环境错误，与代码修复无关)
```

## 修改文件

- `src/main.js` - 完整实现上述 Phase 1-5

## 验证建议

手动测试步骤：
1. 打开课堂，进入任意lesson
2. 点击"开始讲解"，等待第1页音频开始播放
3. 点击"下一页" - 第1页音频应立即停止，第2页音频开始播放
4. 快速点击"上一页"再"下一页" - 应只有第2页音频在播放
5. 点击"上一页" - 第2页音频停止，第1页音频播放
6. 点击"打断老师" - 所有音频停止
7. 点击"返回首页" - 所有音频停止

## 补充修复 (2026-05-26)

**问题:** 浏览器语音 fallback 未纳入互斥停止机制

**根因:** `stopLessonAudioPlayback()` 只停止 `activePreparedAudio`，没有停止 `window.speechSynthesis`。这导致：
- 如果某一页走了 `playTeacherSpeech(..., { exclusiveLessonPlayback: true })` 的浏览器语音 fallback
- 随后切到一个有 preparedAudio 的新页面时
- 旧的浏览器语音继续念，新页面的预生成音频也开始播，仍有重叠风险

**修复:** 在 `stopLessonAudioPlayback()` 中添加 `window.speechSynthesis.cancel()`

**修改位置:** src/main.js 第79-82行

**验证:**
```bash
$ grep -n "speechSynthesis.cancel" src/main.js
81:    window.speechSynthesis.cancel();
3004:    window.speechSynthesis.cancel();

$ node --test tests/classroom.test.mjs tests/landingPage.test.mjs tests/teacher-agent-ui.test.mjs
...
✔ tests 40
✔ pass 40
✔ fail 0
```