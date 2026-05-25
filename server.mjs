import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import {
  buildLessonTtsPackage,
  warmAllLessonTtsPackages,
  getTtsLibraryManifest,
  requestMiniMaxSpeechForText,
} from "./src/services/tts.js";
import { createTeacherAgentService } from "./src/services/teacherAgent.js";
import { synthesizeTeacherNarrationClip } from "./src/services/tts.js";

const teacherAgent = createTeacherAgentService({ synthesizeSpeech: synthesizeTeacherNarrationClip });

const port = Number(process.env.PORT || 3000);
const root = process.cwd();

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function applyNoCacheHeaders(res, extension) {
  if (extension === ".html" || extension === ".js" || extension === ".css") {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  }
}

function resolvePath(urlPath) {
  const safePath = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const candidate = join(root, safePath);
  return candidate.endsWith("/") ? join(candidate, "index.html") : candidate;
}

const MAX_BODY_SIZE = 1024 * 1024; // 1MB

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_SIZE) {
      throw new Error("Request body too large");
    }
    chunks.push(chunk);
  }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (requestUrl.pathname === "/api/tts/preload") {
    try {
      const results = await warmAllLessonTtsPackages();
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(
        JSON.stringify({
          ok: true,
          warmedAt: new Date().toISOString(),
          lessons: results,
          manifest: await getTtsLibraryManifest(),
        }),
      );
      return;
    } catch (error) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: error?.message || "Failed to preload TTS" }));
      return;
    }
  }

  if (requestUrl.pathname === "/api/tts/lesson") {
    const lessonId = requestUrl.searchParams.get("id");
    if (!lessonId) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing lesson id" }));
      return;
    }

    try {
      const payload = await buildLessonTtsPackage(lessonId);
      if (!payload) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Lesson not found" }));
        return;
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(payload));
      return;
    } catch (error) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: error?.message || "Failed to synthesize narration" }));
      return;
    }
  }

  if (requestUrl.pathname === "/api/tts/speak" && req.method === "POST") {
    try {
      const payload = await readJson(req);
      const { text } = payload || {};
      if (!text) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Missing text" }));
        return;
      }
      const { audioHex } = await requestMiniMaxSpeechForText(text);
      // Convert hex to base64 data URL for direct audio playback
      const audioBuffer = Buffer.from(audioHex, "hex");
      const base64 = audioBuffer.toString("base64");
      const dataUrl = `data:audio/mpeg;base64,${base64}`;
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ audioUrl: dataUrl }));
      return;
    } catch (error) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: error?.message || "Failed to synthesize speech" }));
      return;
    }
  }

if (requestUrl.pathname === "/api/teacher/session" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const { lessonId, knowledgePointId } = payload || {};
    if (!lessonId || !knowledgePointId) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing required fields: lessonId, knowledgePointId" }));
      return;
    }
    const result = await teacherAgent.startSession(payload);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to start teacher session" }));
    return;
  }
}

if (requestUrl.pathname === "/api/teacher/ask" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const { sessionId, question } = payload || {};
    if (!sessionId || !question) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing required fields: sessionId, question" }));
      return;
    }
    const result = await teacherAgent.askQuestion(payload);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = error?.message?.includes("not found") ? 404 : 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to answer teacher question" }));
    return;
  }
}

if (requestUrl.pathname === "/api/teacher/slide" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const { sessionId, slideIndex, slideTitle, slideBody, slideNote } = payload || {};
    if (!sessionId) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing sessionId" }));
      return;
    }
    const result = await teacherAgent.updateSlide({
      sessionId,
      slideIndex,
      currentSlide: { title: slideTitle, body: slideBody, note: slideNote },
    });
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = error?.message?.includes("not found") ? 404 : 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to update teacher slide" }));
    return;
  }
}

if (requestUrl.pathname === "/api/teacher/prep" && req.method === "POST") {
  try {
    const payload = await readJson(req);
    const { lessonId, lessonTitle, slides } = payload || {};
    if (!lessonId) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing required field: lessonId" }));
      return;
    }
    if (!Array.isArray(slides)) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Missing or invalid required field: slides (must be an array)" }));
      return;
    }
    const result = await teacherAgent.startLessonPrep(payload);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to start teacher prep" }));
    return;
  }
}

if (requestUrl.pathname === "/api/teacher/prep/status" && req.method === "GET") {
  const jobId = requestUrl.searchParams.get("jobId");
  if (!jobId) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Missing jobId" }));
    return;
  }
  try {
    const rawJob = await teacherAgent.getLessonPrepStatus({ jobId });
    const result = {
      jobId: rawJob.jobId,
      status: rawJob.status,
      percent: rawJob.percent,
      phaseLabel: rawJob.phaseLabel,
      targetSlideCount: rawJob.targetSlideCount,
      error: rawJob.error,
      package: rawJob.status === "ready" ? rawJob.package : undefined,
    };
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(result));
    return;
  } catch (error) {
    res.statusCode = error?.message?.includes("not found") ? 404 : 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: error?.message || "Failed to get teacher prep status" }));
    return;
  }
}

  const pathname = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const filePath = resolvePath(pathname);

  try {
    const body = await readFile(filePath);
    const extension = extname(filePath);
    res.statusCode = 200;
    res.setHeader("Content-Type", mimeTypes[extension] || "application/octet-stream");
    applyNoCacheHeaders(res, extension);
    res.end(body);
  } catch {
    try {
      const fallback = await readFile(join(root, "index.html"));
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      applyNoCacheHeaders(res, ".html");
      res.end(fallback);
    } catch {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end("Not found");
    }
  }
});

server.listen(port, () => {
  console.log(`Math classroom server running at http://localhost:${port}`);
});

export { server };

void warmAllLessonTtsPackages().then(() => {
  console.log("TTS library pre-generated");
}).catch((error) => {
  console.error("TTS pre-generation failed:", error);
});
