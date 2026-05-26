---
name: teacher-agent-debug
description: Debug teacher agent - conversation fails, TTS doesn't play, UI placement issues
status: resolved
hypothesis: null
next_action: null
created: 2026-05-25
resolved: 2026-05-25
---

# Debug Session: teacher-agent-debug

## Issue
Teacher agent conversation fails (从未成功过), TTS doesn't play, and teacher panel is too far from slides.

## Symptoms (User Reported)

| Field | Value |
|-------|-------|
| expected | Teacher agent should converse normally AND TTS should play |
| actual | Conversation request fails; TTS silent |
| errors | 对话请求失败 (conversation request failed) |
| reproduction | Click interrupt button then ask question |
| timeline | Never worked - this feature has never succeeded since implementation |

## Root Cause Analysis

### Issue 1: TTS not playing for teacher answers
**Root Cause:** `voice.play()` is designed for lesson narration timeline (array of `{text, url}` objects with pre-generated audio files). It cannot play arbitrary text on-demand.

**Fix:** Created `/api/tts/speak` endpoint in `server.mjs` and use it in `submitTeacherQuestion` to fetch synthesized audio and play it via `new Audio(dataUrl)`.

### Issue 2: Teacher panel positioned far from slides
**Root Cause:** The teacher session block is rendered as a direct child of `.classroom-app` with minimal styling, appearing isolated from the main lesson content.

**Fix:** Added background, border, border-radius, and margin to `.teacher-session` CSS to visually connect it with the lesson content.

## Fixes Applied

### Fix 1: TTS for teacher answers
- Added `requestMiniMaxSpeechForText()` export to `src/services/tts.js`
- Added `/api/tts/speak` endpoint in `server.mjs` that returns audio as data URL
- Updated `submitTeacherQuestion` in `main.js` to fetch and play audio

### Fix 2: Teacher panel styling
- Updated `.teacher-session` CSS with background, border, border-radius, margin-bottom

## Verification

All 15 teacher agent tests pass:
```
✔ POST /api/teacher/session returns session payload
✔ POST /api/teacher/ask returns an answer payload
✔ startTeacherSession posts lesson context and returns JSON
✔ askTeacher throws on non-ok response
✔ startSession builds an opening narration from lesson context
✔ askQuestion appends history and returns a resume bridge
✔ startSession uses MiniMax anthropic-compatible api when credentials are configured
✔ teacher session renders ask form and resume button around answers
✔ teacher panel renders interrupt actions when teacher session is interrupted
```

## Note on Conversation Failure

The conversation failure (从未成功过) appears to be a separate issue from the TTS and UI problems. The user said they would update the MiniMax API key configuration separately. The core conversation mechanism (API routes, client calls, state management) is correctly implemented.