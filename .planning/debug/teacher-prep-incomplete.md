---
name: teacher-prep-incomplete
description: Teacher prep feature incomplete - real UI path not connected, TTS not injected, first slide not using package
status: resolved
hypothesis: null
next_action: null
created: 2026-05-25
resolved: 2026-05-25

## Fixes Applied

### Fix 1: Real open-explanation handler now starts prep + poll
- **Commit:** `8c31959`
- `handleClick` `open-explanation` branch now calls `startTeacherLessonPrep()` + `pollTeacherPrepUntilReady()`
- Only plays `voice.replay()` if prep is already ready

### Fix 2: SynthesizeSpeech injected in server
- **Commit:** `25bc041`
- `synthesizeTeacherNarrationClip` imported from tts.js and passed to `createTeacherAgentService()`
- Prep jobs now pre-generate real MiniMax TTS audio

### Fix 3: First slide plays from teacherLessonPackage
- **Commit:** `8c31959` (same commit as Fix 1)
- After poll completes, first slide plays from `teacherLessonPackage.slides[0].audioUrl`
- Falls back to `voice.replay()` only if no prepared audio available

### Fix 4: Phase label distinguishes narration vs audio
- **Commit:** `77bad28`
- `completedAudioCount < completedNarrationCount` → "讲解语音"
- `completedNarrationCount < target` → "讲解文案"
- Otherwise → "讲解生成完毕"
---

# Debug Session: teacher-prep-incomplete

## Issue
Teacher prep feature (7 tasks) appears complete in tests but real UI paths are not connected.

## Symptoms (User Findings)

### High Issue 1: Real click path doesn't start teacher prep
**Expected:** `handleClick -> open-explanation` should call `/api/teacher/prep` and poll until 100%
**Actual:** Real `open-explanation` branch in `handleClick` only calls `advanceFlow()` and `voice.replay()` — no prep start/poll
**Evidence:** `src/main.js (line 1955)` — prep+poll logic only exists in `runActionForTest()` at `src/main.js (line 2916)`

### High Issue 2: synthesizeTeacherNarrationClip not injected in server
**Expected:** Prep job uses MiniMax TTS to pre-generate audio files
**Actual:** `server.mjs (line 11)` creates teacherAgent with no `synthesizeSpeech` — falls back to no-audio stub
**Evidence:** `src/services/teacherAgent.js (line 291)` — default synthesizeSpeech returns `{ audioUrl: "", backend: "browser", fallback: true }`

### High Issue 3: First slide uses old narrationTimeline, not package
**Expected:** First slide plays from `teacherLessonPackage.slides[0].audioUrl`
**Actual:** `src/main.js (line 1955)` — `voice.replay(pkg.narrationTimeline)` still used
**Evidence:** Only `prev-slide` and `next-slide` handlers read `teacherLessonPackage` — `src/main.js (line 1985, 2036)`

### Medium Issue: Phase label inaccurate during audio generation
**Expected:** Phase label shows "语音生成中" during audio phase
**Actual:** `src/services/teacherAgent.js (line 274)` — label says "讲解文案" even during audio generation

## Proposed Fix Order

1. Fix real `handleClick -> open-explanation` to call prep + poll
2. Inject `synthesizeTeacherNarrationClip` into server.mjs teacherAgent creation
3. Fix first slide opening to use `teacherLessonPackage.slides[0]`
4. Fix phaseLabel to distinguish narration vs audio phases
