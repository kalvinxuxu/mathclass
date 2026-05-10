import { spawn } from "node:child_process";
import { constants as fsConstants } from "node:fs";
import { access, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { lessons } from "../data/mathCourse.js";

const root = process.cwd();
const ttsRoot = join(root, "output", "tts");
const ttsScriptPath = join(root, "scripts", "generate-tts.ps1");
const voiceName = "Microsoft Huihui Desktop";

const inFlightPackages = new Map();

async function fileExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function runPowerShell(scriptPath, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "powershell",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath, ...args],
      {
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr.trim() || `PowerShell exited with code ${code}`));
    });
  });
}

export function getLessonById(lessonId) {
  return lessons.find((lesson) => lesson.id === lessonId) || null;
}

export function getLessonTtsLinePath(lessonId, index) {
  const fileName = `${String(index).padStart(2, "0")}.wav`;
  return {
    fileName,
    filePath: join(ttsRoot, lessonId, fileName),
    url: `/output/tts/${lessonId}/${fileName}`,
  };
}

export function getTtsLessonManifest(lessonId) {
  const lesson = getLessonById(lessonId);
  if (!lesson) {
    return null;
  }

  return {
    lessonId,
    title: lesson.title,
    voice: voiceName,
    lines: lesson.narration.map((text, index) => {
      const { fileName, filePath, url } = getLessonTtsLinePath(lessonId, index);
      return {
        index,
        text,
        fileName,
        filePath,
        url,
      };
    }),
  };
}

async function synthesizeLineToWav(text, outputFile) {
  await mkdir(dirname(outputFile), { recursive: true });
  if (await fileExists(outputFile)) {
    return;
  }

  await runPowerShell(ttsScriptPath, ["-Text", text, "-OutFile", outputFile, "-VoiceName", voiceName]);
}

export async function buildLessonTtsPackage(lessonId) {
  const manifest = getTtsLessonManifest(lessonId);
  if (!manifest) {
    return null;
  }

  const lessonDir = join(ttsRoot, lessonId);
  await mkdir(lessonDir, { recursive: true });

  const lines = [];
  for (const line of manifest.lines) {
    await synthesizeLineToWav(line.text, line.filePath);
    lines.push({
      index: line.index,
      text: line.text,
      url: line.url,
    });
  }

  return {
    lessonId: manifest.lessonId,
    title: manifest.title,
    voice: manifest.voice,
    lines,
  };
}

export async function ensureLessonTtsPackage(lessonId) {
  if (!lessonId) {
    return null;
  }

  if (inFlightPackages.has(lessonId)) {
    return inFlightPackages.get(lessonId);
  }

  const promise = buildLessonTtsPackage(lessonId).finally(() => {
    inFlightPackages.delete(lessonId);
  });

  inFlightPackages.set(lessonId, promise);
  return promise;
}

export async function warmAllLessonTtsPackages() {
  const results = [];

  for (const lesson of lessons) {
    const packageResult = await ensureLessonTtsPackage(lesson.id);
    results.push({
      lessonId: lesson.id,
      title: lesson.title,
      lines: packageResult?.lines.length || 0,
    });
  }

  return results;
}

export async function getTtsLibraryManifest() {
  const library = [];

  for (const lesson of lessons) {
    const manifest = getTtsLessonManifest(lesson.id);
    const lines = [];

    for (const line of manifest?.lines || []) {
      lines.push({
        index: line.index,
        url: line.url,
        cached: await fileExists(line.filePath),
      });
    }

    library.push({
      lessonId: lesson.id,
      title: lesson.title,
      lineCount: lesson.narration.length,
      voice: voiceName,
      lines,
    });
  }

  return library;
}
