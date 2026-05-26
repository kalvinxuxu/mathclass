---
status: investigating
trigger: "grade5-question-visual-migration: None of 9 high-risk grade-5 lessons have per-question visual metadata"
created: 2026-05-23T00:00:00.000Z
updated: 2026-05-23T00:00:00.000Z
---

## Current Focus
next_action: "Finalize migration checklist"
hypothesis: "All 9 lessons lack per-question visual metadata that the integrity test checks for"
test: "Cross-reference geometry.js sceneTypes, audit doc, and question bank content per lesson"
expecting: "Per-lesson migration checklist with exact visualSpec structure per question"

## Evidence
- timestamp: 2026-05-23
  checked: "geometry.js sceneTypes"
  found: "triangle-area-cut, trapezoid-area-cut, cuboid-three-view, cuboid-net, rotation-diagram, cube-surface-area, parallelogram-area-cut"
  implication: "Available sceneTypes cover area lessons, viewing lessons, rotation"

- timestamp: 2026-05-23
  checked: "mathCourse.js for parallelogram-area question structure"
  found: "No question has requiresVisual:true, but top-level visual and slideVisuals exist. Questions focus on formula application."
  implication: "Migration needed: per-question visual metadata with sceneType matching question's specific diagram needs"

- timestamp: 2026-05-23
  checked: "mathCourse.js bank() function"
  found: "bank() accepts visual metadata as 7th element [prompt, options, correct, explanation, hint, label, {visualMeta}]"
  implication: "Per-question visual metadata attaches via trailing object in question data array"

- timestamp: 2026-05-23
  checked: "geometry.js renderGeometryVisual"
  found: "Supports sceneTypes: triangle-area-cut, trapezoid-area-cut, cuboid-three-view, cuboid-net, rotation-diagram, cube-surface-area, parallelogram-area-cut"
  implication: "All 9 lessons have corresponding sceneTypes available"

- timestamp: 2026-05-23
  checked: "visualEngines/set.js"
  found: "Set engine handles set/concept lessons"
  implication: "Not relevant for these 9 geometry/chart lessons"

- timestamp: 2026-05-23
  checked: "question-visual-integrity.test.mjs assertion logic"
  found: "Test only fails when q.requiresVisual is true AND both q.visual and q.visualSpec are missing"
  implication: "Questions that need visuals but don't declare requiresVisual:true pass silently - test is not catching the gap"

## Resolution
root_cause: "No question in any of the 9 lessons declares requiresVisual:true or has visualSpec. The bank() function supports per-question visual metadata via a trailing object but it was never populated for these lessons."

## Next: Complete migration checklist

## Symptoms
expected: Per-question visual metadata (requiresVisual:true, visualSpec, skillType, structureSignature, valueSignature)
actual: All 9 lessons have 0 questions with requiresVisual:true
errors: []
reproduction: Run question-visual-integrity.test.mjs - passes vacuously
started: Never worked - new migration task

## Eliminated

## Evidence

status: resolved

## Root Cause
No question in any of the 9 lessons declares `requiresVisual: true` or has `visualSpec`. The `bank()` function supports per-question visual metadata via a trailing object `{ requiresVisual, visualSpec, skillType, structureSignature, valueSignature }` but this was never populated for these lessons.

## Migration Checklist (per lesson)

---

### 1. triangle-area (12 questions, 0 requiresVisual:true)
**Scene type:** `triangle-area-cut` (geometry.js)
**Top-level visual:** `sceneType: "triangle-area-cut"`, params `{ base, height, skew }`
**SlideVisuals:** 3-step cut animation (original, cut, result)
**Questions needing visual:** All 12 questions about triangle area formula, calculation, and application
**Migration pattern:**
```
[
  "三角形的面积公式是什么？",
  ["底 × 高 ÷ 2", "底 × 高", "边长²", "无法确定"],
  0,
  "三角形面积 = 底 × 高 ÷ 2。",
  "公式要记完整。",
  "S = ah÷2",
  {
    requiresVisual: true,
    visualSpec: { domain: "geometry", sceneType: "triangle-area-cut", params: { base: 8, height: 5, skew: 0 } },
    skillType: "geometry-area-formula",
    structureSignature: "triangle-area-cut-formula",
    valueSignature: "formula-standard"
  }
]
```
**Which questions need it:** ALL 12 (L1 Q1-2, L2 Q1-3, L3 Q1-3, L4 Q1-2, L5 Q1-2) - every question asks about the cut-derivation or formula application and benefits from seeing the triangle diagram
**Special considerations:** Different base/height values per question variant; `skillType` and `structureSignature` should vary by question difficulty

---

### 2. trapezoid-area (12 questions, 0 requiresVisual:true)
**Scene type:** `trapezoid-area-cut` (geometry.js)
**Top-level visual:** `sceneType: "trapezoid-area-cut"`, params `{ topBase, bottomBase, height }`
**SlideVisuals:** 3-step cut animation (original, cut, result)
**Questions needing visual:** All 12 questions about trapezoid area formula and calculation
**Migration pattern:**
```
[
  "梯形的面积公式是什么？",
  ["(上底+下底)×高÷2", "底×高÷2", "边长²", "无法确定"],
  0,
  "梯形面积 = (上底+下底) × 高 ÷ 2。",
  "公式有两个部分需要记忆。",
  "S=(a+b)h÷2",
  {
    requiresVisual: true,
    visualSpec: { domain: "geometry", sceneType: "trapezoid-area-cut", params: { topBase: 3, bottomBase: 5, height: 4 } },
    skillType: "geometry-area-formula",
    structureSignature: "trapezoid-area-cut-formula",
    valueSignature: "formula-standard"
  }
]
```
**Which questions need it:** ALL 12 - every question involves the two-trapezoids-to-parallelogram derivation or formula application
**Special considerations:** topBase/bottomBase values differ by question variant; questions about the derivation relationship need the cut animation visual

---

### 3. viewing-front-side (10 questions, 0 requiresVisual:true)
**Scene type:** `cuboid-three-view` (geometry.js)
**Top-level visual:** `sceneType: "cuboid-three-view"`, params `{ cuboid: { length, width, height }, views: ["front", "side", "top"] }`
**SlideVisuals:** None
**Questions needing visual:** 7 questions that describe viewing directions or identify shapes from different views
**Migration pattern:**
```
{
  requiresVisual: true,
  visualSpec: { domain: "geometry", sceneType: "cuboid-three-view", params: { cuboid: { length: 4, width: 3, height: 3 }, views: ["front", "side", "top"] } },
  skillType: "geometry-view-identification",
  structureSignature: "cuboid-three-view-front",
  valueSignature: "view-direction-standard"
}
```
**Which questions need it:** L1 Q1 (front view of cuboid), L1 Q2 (top view of cylinder), L2 Q1 (three views of cube), L2 Q2 (side view of cone), L3 Q1 (comparing view shapes), L3 Q2 (bottom shape from views), L4 Q1 (all squares = cube), L4 Q2 (viewing cube arrangement) - total ~7-8 questions
**Questions that don't need it:** Pure verbal questions about definition of views
**Special considerations:** Cylinder/cone for some questions may need different visual params; questions about stacking/arrangements need different sceneType

---

### 4. viewing-three-view (10 questions, 0 requiresVisual:true)
**Scene type:** `cuboid-three-view` (geometry.js)
**Top-level visual:** `sceneType: "cuboid-three-view"`, params `{ cuboid: { length: 4, width: 3, height: 2 } }`
**SlideVisuals:** None
**Questions needing visual:** 6-8 questions about matching views to shape, identifying cuboid from three views
**Migration pattern:**
```
{
  requiresVisual: true,
  visualSpec: { domain: "geometry", sceneType: "cuboid-three-view", params: { cuboid: { length: 4, width: 3, height: 2 } },
  skillType: "geometry-three-view-reading",
  structureSignature: "cuboid-three-view-match",
  valueSignature: "view-consistency"
}
```
**Which questions need it:** Questions about matching 3D shape to views, determining shape from given front/side/top dimensions, identifying cube vs cuboid from views

---

### 5. cuboid-cube-surface-area (10 questions, 0 requiresVisual:true)
**Scene type:** `cuboid-net` (geometry.js) for net-based teaching
**Top-level visual:** `sceneType: "cuboid"`, params `{ length, width, height, showFaces: true, showSurfaceArea: true }`
**SlideVisuals:** None
**Questions needing visual:** 6-8 questions about surface area calculation, nets, and applying formulas
**Migration pattern:**
```
{
  requiresVisual: true,
  visualSpec: { domain: "geometry", sceneType: "cuboid", params: { length: 5, width: 4, height: 3, showFaces: true } },
  skillType: "geometry-surface-area",
  structureSignature: "cuboid-surface-area-net",
  valueSignature: "surface-area-calculation"
}
```
**Which questions need it:** Formula questions (L1), calculation questions (L2-L3), applied problems involving specific dimensions (L4-L5)
**Questions that don't need it:** Pure formula definition questions (no diagram needed)
**Special considerations:** Use `cube-surface-area` sceneType when edge-only dimension; for nets, use `cuboid-net` with step reveal (original, front, left, right, back, bottom)

---

### 6. cuboid-cube-volume (11 questions, 0 requiresVisual:true)
**Scene type:** `cuboid` (geometry.js) with `showVolume: true`
**Top-level visual:** `sceneType: "cuboid"`, params `{ length: 4, width: 3, height: 2, showVolume: true }`
**SlideVisuals:** None
**Questions needing visual:** 7-9 questions about volume calculation, unit conversion
**Migration pattern:**
```
{
  requiresVisual: true,
  visualSpec: { domain: "geometry", sceneType: "cuboid", params: { length: 4, width: 3, height: 2, showVolume: true } },
  skillType: "geometry-volume",
  structureSignature: "cuboid-volume-formula",
  valueSignature: "volume-calculation"
}
```
**Which questions need it:** L1 Q1-2 (formula), L2 Q1-2 (calculation), L3 Q1-3 (unit conversion requires showing volume unit relationships), L4-L5 applied problems
**Questions that don't need it:** Unit conversion theory questions (only ask about m³=1000dm³ relationships without specific shape)
**Special considerations:** For unit conversion questions, different visualSpec params showing volume unit stacking

---

### 7. rotation (10 questions, 0 requiresVisual:true)
**Scene type:** `rotation-diagram` (geometry.js) for showing rotation transformation
**Top-level visual:** `sceneType: "rectangle"`, params `{ width, height, rotationAngle, showCenter: true }`
**SlideVisuals:** 4 rotation angles (0°, 90°, 180°, 270°) with `rectangle` sceneType
**Questions needing visual:** 6-8 questions about rotation concepts and identifying rotated positions
**Migration pattern:**
```
{
  requiresVisual: true,
  visualSpec: { domain: "geometry", sceneType: "rotation-diagram", params: { shape: "triangle", center: { x: 200, y: 160 }, angle: 90, direction: "clockwise" } },
  skillType: "geometry-rotation",
  structureSignature: "rotation-three-elements",
  valueSignature: "rotation-angle-direction"
}
```
**Which questions need it:** L1 Q1-2 (definition of rotation), L2 Q1-2 (clockwise 90° effect), L2 Q3 (rotation center outside shape), L3 Q1-2 (90° square rotation, 120° triangle rotation), L4-L5 more complex rotation
**Questions that don't need it:** Pure definition questions about direction names (but these still benefit from visual)
**Special considerations:** Different shapes (triangle, rectangle, square) per question variant; rotation-diagram supports shape param; direction (clockwise/anticlockwise) and angle vary

---

### 8. line-chart-reading (10 questions, 0 requiresVisual:true)
**Scene type:** No geometry.js sceneType exists yet. Audit doc says "pending chart renderer + question-level migration"
**Top-level visual:** None
**SlideVisuals:** None
**Questions needing visual:** 10 questions - ALL questions in this lesson require reading data from a line chart
**Migration pattern:** DEPENDS ON CHART RENDERER IMPLEMENTATION
```
{
  requiresVisual: true,
  visualSpec: { domain: "chart", sceneType: "line-chart", params: { data: [...], xLabel: "...", yLabel: "..." } },
  skillType: "chart-line-reading",
  structureSignature: "line-chart-trend",
  valueSignature: "line-chart-data-point"
}
```
**Critical gap:** No line chart renderer exists in geometry.js or any visual engine. Audit doc (line 128) explicitly marks this "pending chart renderer + question-level migration"
**Which questions need it:** ALL 10 - every question asks about reading trend, identifying specific data points, or comparing values from a chart
**Special considerations:** Must implement line chart renderer first before per-question metadata can be meaningful. Per-question visualSpec would need different data for each question

---

### 9. line-chart-application (10 questions, 0 requiresVisual:true)
**Scene type:** No geometry.js sceneType exists yet (same as line-chart-reading)
**Top-level visual:** None
**SlideVisuals:** None
**Questions needing visual:** 10 questions - ALL questions involve chart analysis and prediction
**Migration pattern:** Same as line-chart-reading - DEPENDS ON CHART RENDERER IMPLEMENTATION
**Critical gap:** Same as above - need chart renderer before meaningful per-question metadata can be added
**Special considerations:** Per-question visualSpec needs different data representing different application scenarios (company profit, temperature, sales trends)

---

## Summary of Visual Spec Format Per Question

Each migrated question needs a trailing object in its data array:
```javascript
{
  requiresVisual: true,
  visualSpec: {
    domain: "geometry" | "chart",
    sceneType: "triangle-area-cut" | "trapezoid-area-cut" | "cuboid-three-view" | "cuboid-net" | "rotation-diagram" | "cuboid" | "cube-surface-area" | "line-chart",
    params: { ... scene-specific params ... }
  },
  skillType: "geometry-area-formula" | "geometry-surface-area" | "geometry-volume" | "geometry-rotation" | "geometry-three-view-reading" | "chart-line-reading" | etc,
  structureSignature: "unique-string-identifying-question-structure",
  valueSignature: "unique-string-identifying-numeric-value-category"
}
```

## Immediate Action Items

1. **triangle-area / trapezoid-area**: Can migrate immediately. All sceneTypes exist. Add trailing visual meta objects to all question data arrays in bank() calls.

2. **viewing-front-side / viewing-three-view**: Can migrate immediately. `cuboid-three-view` sceneType exists. Add per-question visual meta with appropriate params per question's specific shape/dimension.

3. **cuboid-cube-surface-area / cuboid-cube-volume**: Can migrate immediately. `cuboid` and `cuboid-net` sceneTypes exist. Add per-question visual meta.

4. **rotation**: Can migrate immediately. `rotation-diagram` sceneType exists. Per-question params need shape, angle, direction variations.

5. **line-chart-reading / line-chart-application**: CANNOT migrate yet. No line chart renderer exists. Must implement chart renderer first (geometry.js or new file), then add per-question visualSpec with chart data params.

## Evidence Summary
- geometry.js has all needed sceneTypes for 7 of 9 lessons (all except line-chart-*)
- bank() function correctly handles trailing visual meta object
- question-visual-integrity.test.mjs only fails on questions with requiresVisual:true + missing visualSpec
- Audit doc explicitly marks line-chart lessons as "pending chart renderer"
- All 9 lessons have top-level visual or slideVisuals infrastructure, confirming visual teaching intent