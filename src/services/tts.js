import { constants as fsConstants, readFileSync } from "node:fs";
import { access, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { lessons } from "../data/mathCourse.js";

const root = process.cwd();
const envPath = join(root, ".env");
const ttsRoot = join(root, "output", "tts", "minimax");
const loadedEnv = loadDotenv(envPath);
const minimaxApiKey =
  process.env.MINIMAX_API_KEY ||
  process.env.MINIMAX_TTS_API_KEY ||
  loadedEnv.MINIMAX_API_KEY ||
  loadedEnv.MINIMAX_TTS_API_KEY ||
  "";
const minimaxBaseUrl =
  process.env.MINIMAX_TTS_BASE_URL ||
  loadedEnv.MINIMAX_TTS_BASE_URL ||
  "https://api.minimaxi.com";
const minimaxModel = process.env.MINIMAX_TTS_MODEL || loadedEnv.MINIMAX_TTS_MODEL || "speech-2.8-hd";
const minimaxVoiceId =
  process.env.MINIMAX_TTS_VOICE_ID || loadedEnv.MINIMAX_TTS_VOICE_ID || "female-yu";
const minimaxAudioFormat =
  process.env.MINIMAX_TTS_AUDIO_FORMAT || loadedEnv.MINIMAX_TTS_AUDIO_FORMAT || "mp3";

const inFlightPackages = new Map();

function loadDotenv(filePath) {
  try {
    if (!filePath) {
      return {};
    }
    const content = readFileSync(filePath, "utf8");
    return Object.fromEntries(parseDotenvContent(content));
  } catch {
    return {};
  }
}

function parseDotenvContent(content) {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const index = line.indexOf("=");
      const key = line.slice(0, index).trim();
      let value = line.slice(index + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return [key, value];
    });
}

async function fileExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

function hasMiniMaxCredentials() {
  return minimaxApiKey.trim().length > 0;
}

export function getMiniMaxTtsConfig() {
  return {
    provider: "minimax",
    hasCredentials: hasMiniMaxCredentials(),
    model: minimaxModel,
    voice: minimaxVoiceId,
    audioFormat: minimaxAudioFormat,
    baseUrl: minimaxBaseUrl,
  };
}

function buildMiniMaxRequest(text) {
  return {
    model: minimaxModel,
    text,
    stream: false,
    output_format: "hex",
    voice_setting: {
      voice_id: minimaxVoiceId,
      speed: 0.96,
      vol: 1,
      pitch: 0,
      emotion: "calm",
    },
    audio_setting: {
      sample_rate: 32000,
      bitrate: 128000,
      format: minimaxAudioFormat,
      channel: 1,
    },
    text_normalization: true,
    language_boost: "Chinese",
    subtitle_enable: false,
  };
}

async function requestMiniMaxSpeech(text) {
  if (!hasMiniMaxCredentials()) {
    throw new Error("MiniMax API key is not configured.");
  }

  const response = await fetch(`${minimaxBaseUrl.replace(/\/$/, "")}/v1/t2a_v2`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${minimaxApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildMiniMaxRequest(text)),
  });

  const raw = await response.text();
  let payload = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const reason =
      payload?.base_resp?.status_msg ||
      payload?.error ||
      raw.trim() ||
      `MiniMax TTS request failed with ${response.status}`;
    throw new Error(reason);
  }

  if (payload?.base_resp?.status_code && payload.base_resp.status_code !== 0) {
    throw new Error(payload.base_resp.status_msg || "MiniMax TTS returned an error.");
  }

  const audioHex = payload?.data?.audio;
  if (!audioHex || typeof audioHex !== "string") {
    throw new Error("MiniMax TTS response did not include audio data.");
  }

  return {
    audioHex,
    extraInfo: payload.extra_info || {},
    traceId: payload.trace_id || "",
  };
}

function decodeHexAudio(audioHex) {
  const normalized = audioHex.trim();
  return Buffer.from(normalized, "hex");
}

export function getLessonById(lessonId) {
  return lessons.find((lesson) => lesson.id === lessonId) || null;
}

export function getLessonTtsLinePath(lessonId, index) {
  const fileName = `${String(index).padStart(2, "0")}.${minimaxAudioFormat}`;
  return {
    fileName,
    filePath: join(ttsRoot, lessonId, fileName),
    url: `/output/tts/minimax/${lessonId}/${fileName}`,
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
    provider: "minimax",
    model: minimaxModel,
    voice: minimaxVoiceId,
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

async function synthesizeLineToAudio(text, outputFile) {
  await mkdir(dirname(outputFile), { recursive: true });
  if (await fileExists(outputFile)) {
    return;
  }

  const { audioHex } = await requestMiniMaxSpeech(text);
  await writeFile(outputFile, decodeHexAudio(audioHex));
}

export async function requestMiniMaxSpeechForText(text) {
  const { audioHex, extraInfo, traceId } = await requestMiniMaxSpeech(text);
  return { audioHex, extraInfo, traceId };
}

export async function synthesizeTeacherNarrationClip({ text, lessonId, slideIndex }) {
  try {
    const { audioHex, voice } = await requestMiniMaxSpeechForText(text);
    const fileName = `teacher-slide-${String(slideIndex).padStart(2, "0")}.mp3`;
    const filePath = join(ttsRoot, lessonId, fileName);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, Buffer.from(audioHex, "hex"));
    return {
      ok: true,
      audioUrl: `/output/tts/minimax/${lessonId}/${fileName}`,
      backend: "server",
      fallback: false,
      voice,
    };
  } catch (err) {
    return {
      ok: false,
      audioUrl: "",
      backend: "browser",
      fallback: true,
      voice: "browser",
      error: err.message,
    };
  }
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
    await synthesizeLineToAudio(line.text, line.filePath);
    lines.push({
      index: line.index,
      text: line.text,
      url: line.url,
    });
  }

  return {
    lessonId: manifest.lessonId,
    title: manifest.title,
    provider: manifest.provider,
    model: manifest.model,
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
  if (!hasMiniMaxCredentials()) {
    return lessons.map((lesson) => ({
      lessonId: lesson.id,
      title: lesson.title,
      lines: 0,
      skipped: true,
      reason: "MiniMax API key is not configured.",
    }));
  }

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
      provider: "minimax",
      model: minimaxModel,
      voice: minimaxVoiceId,
      lines,
    });
  }

  return library;
}
