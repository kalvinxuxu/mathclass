# Curriculum Selector - Test Evidence

## Date: 2026-05-24

## Feature: Grade/Volume selector on home screen

### Bug Fixed
**Root cause**: When `localStorage` had `grade5-volume1` as the saved curriculum key (a reserved/placeholder curriculum), `buildLessonsForCurriculum` returned an empty array because that key wasn't "available". The app was loading `currentLessons = []`, and `getCurrentLesson()` returned `undefined`, causing `buildLessonPackage` to fail with `Cannot read properties of undefined (reading 'slides')`.

**Fix**: Changed `initCurriculumFromStorage()` to use `isCurriculumAvailable(saved)` instead of just checking `CURRICULUM_KEYS.includes(saved)`:
```javascript
function initCurriculumFromStorage() {
  const saved = localStorage.getItem("curriculumKey");
  currentCurriculumKey = (saved && isCurriculumAvailable(saved)) ? saved : "grade5-volume2";
}
```

**Additional fix**: Updated `index.html` version to `v=20260524g` to bypass browser's cached old JS files.

### Files Modified
1. `src/main.js` - Added curriculum state management with `loadCurriculum()`, `initCurriculumFromStorage()`, `bootstrapCurriculum()`, `renderCurriculumSelector()`, `getCurrentLessonProxy()`, `getLessonByIndexProxy()`, `getLessonCountProxy()`, `getLessonIndexByPointIdProxy()`. Updated `renderHomeScreen()` and `renderKnowledgeGraph()` to use `currentCurriculum.units` instead of the old `curriculum` import. Updated `render()` to add loading guard.
2. `src/styles/theme.css` - Added `.curriculum-selector` and `.curriculum-card` styles
3. `index.html` - Updated version to `20260524g`

### Verified behavior

**Home screen loaded correctly**:
- Header: "小学数学 AI 课堂"
- Subtitle: "5年级下册 · 人教版" (correct grade 5 volume 2)
- Curriculum grid: 12 cards (grades 1-6 × volumes 1-2)
- Only "5年级 下册" card is active/clickable (highlighted with accent color)
- All other cards show 🔒 "即将推出" (coming soon)
- Knowledge graph shows 14 units with 48 lessons total
- "分数的意义" marked as "当前" (current)

**Evidence**: `test_evidences/curriculum_selector/verification_20260524.png`

**Note on old error messages**: The browser console shows errors referencing `v=20260510e` - these are cached messages from the previous broken session (before the bug was fixed). The current page loads correctly with `v=20260524g` and no new errors are being generated.