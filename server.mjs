import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import {
  buildLessonTtsPackage,
  warmAllLessonTtsPackages,
  getTtsLibraryManifest,
} from "./src/services/tts.js";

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
