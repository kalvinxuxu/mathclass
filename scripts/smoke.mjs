import { readFile } from "node:fs/promises";

const files = [
  "index.html",
  "server.mjs",
  ".env.example",
  "src/main.js",
  "src/data/mathCourse.js",
  "src/services/tts.js",
  "src/utils/classroom.js",
  "src/utils/interactionBoard.js",
  "src/utils/landingPage.js",
  "src/utils/quiz.js",
  "src/utils/speech.js",
  "src/styles/global.css",
  "src/styles/theme.css",
  "docs/superpowers/specs/2026-05-11-curriculum-hierarchy-design.md",
  "docs/superpowers/plans/2026-05-11-curriculum-hierarchy-difficulty-bank.md",
];

for (const file of files) {
  await readFile(new URL(`../${file}`, import.meta.url));
}

console.log("Smoke check passed");
