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
];

for (const file of files) {
  await readFile(new URL(`../${file}`, import.meta.url));
}

console.log("Smoke check passed");
