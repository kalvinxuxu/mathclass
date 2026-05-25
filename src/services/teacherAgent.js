import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const envPath = join(root, ".env");
const loadedEnv = loadDotenv(envPath);

function loadDotenv(filePath) {
  try {
    if (!filePath) return {};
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

function createId() {
  return `teacher-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getTeacherAgentConfig(overrides = {}) {
  return {
    apiKey:
      overrides.apiKey ??
      process.env.MINIMAX_API_KEY ??
      process.env.MINIMAX_TEXT_API_KEY ??
      loadedEnv.MINIMAX_API_KEY ??
      loadedEnv.MINIMAX_TEXT_API_KEY ??
      "",
    baseUrl:
      overrides.baseUrl ??
      process.env.MINIMAX_TEXT_BASE_URL ??
      loadedEnv.MINIMAX_TEXT_BASE_URL ??
      "https://api.minimax.io/anthropic",
    model:
      overrides.model ??
      process.env.MINIMAX_TEXT_MODEL ??
      loadedEnv.MINIMAX_TEXT_MODEL ??
      "MiniMax-M2.7",
    fetchImpl: overrides.fetchImpl ?? fetch,
  };
}

function hasMiniMaxCredentials(config) {
  return config.apiKey.trim().length > 0;
}

function buildOpeningNarration(input) {
  const { lessonTitle, lessonFocus, currentSlide } = input;
  return `今天我们先来学"${lessonTitle}"。这一页最重要的是：${lessonFocus}。${currentSlide?.body || ""}`.trim();
}

function buildSlideNarrationPrompt(input) {
  const { lessonTitle, currentSlide } = input;
  return [
    `当前知识点：${lessonTitle}`,
    `当前页标题：${currentSlide?.title || ""}`,
    `当前页内容：${currentSlide?.body || ""}`,
    `当前页备注：${currentSlide?.note || ""}`,
    "请你以老师口吻，围绕这一页内容做一句简短的讲解，控制在 40 到 80 字。语言要亲切自然，像在和学生面对面说话。",
  ].filter(Boolean).join("\n");
}

function buildSlideFallbackNarration(input) {
  const { currentSlide, lessonTitle } = input;
  if (currentSlide?.body) {
    return `${currentSlide.title}：${currentSlide.body}`;
  }
  return `我们接着来看"${lessonTitle}"这一页的重要内容。`;
}

function buildFallbackAnswer(input) {
  const { question = "", lessonContext } = input;
  return `你问得很好。围绕"${lessonContext.lessonTitle}"，我们先抓住关键：${question.includes("为什么") ? "因为只有平均分，分出来的每一份才一样大，分数才有确定意义。" : "这和当前知识点的核心定义有关。"}`;
}

function createPrepJobId() {
  return `teacher-prep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function computePrepPercent({ completedNarrationCount, completedAudioCount, targetSlideCount }) {
  if (!targetSlideCount) return 100;
  const perNarration = 50 / targetSlideCount;
  const perAudio = 50 / targetSlideCount;
  return Math.round((completedNarrationCount * perNarration) + (completedAudioCount * perAudio));
}

function clampPrepSlides(slides = []) {
  return slides.slice(0, 5).map((slide, index) => ({
    slideIndex: index,
    title: slide.title || `第${index + 1}页`,
    body: slide.body || "",
    note: slide.note || "",
    narrationText: "",
    audioUrl: "",
    audioBackend: "",
    status: "pending",
    usedFallbackNarration: false,
    usedFallbackAudio: false,
  }));
}

async function buildTeacherLessonPackage({ slides, lessonTitle, buildNarration, synthesizeSpeech, onProgress }) {
  let completedNarrationCount = 0;
  let completedAudioCount = 0;

  for (const slide of slides) {
    slide.status = "generating-narration";
    const narration = await buildNarration({ lessonTitle, currentSlide: slide });
    slide.narrationText = narration.text;
    slide.usedFallbackNarration = narration.fallback;
    completedNarrationCount += 1;

    slide.status = "generating-audio";
    const audio = await synthesizeSpeech({ text: slide.narrationText, lessonId: lessonTitle, slideIndex: slide.slideIndex });
    slide.audioUrl = audio.audioUrl;
    slide.audioBackend = audio.backend;
    slide.usedFallbackAudio = audio.fallback;
    slide.status = narration.fallback || audio.fallback ? "fallback-ready" : "ready";
    completedAudioCount += 1;

    if (onProgress) {
      onProgress({ completedNarrationCount, completedAudioCount });
    }
  }

  return {
    completedNarrationCount,
    completedAudioCount,
    slides,
  };
}

function buildSystemPrompt() {
  return [
    "你是一位温柔、鼓励式的小学数学老师。",
    "你的任务是围绕当前知识点进行讲解和答疑。",
    "允许用生活化类比和补充例子，但不要脱离当前课题太远。",
    "回答时语言简洁、亲切、适合小学生理解。",
    "如果学生提问，先直接回答，再自然引导回当前页面的关键知识点。",
    "不要输出 markdown 标题、列表或 JSON，只输出老师要说的话。",
  ].join("\n");
}

function buildOpeningUserPrompt(input) {
  const slideSummary = (input.slides || [])
    .map((slide, index) => `${index + 1}. ${slide.title}：${slide.body}`)
    .join("\n");

  return [
    `当前知识点：${input.lessonTitle}`,
    `课堂目标：${input.lessonFocus}`,
    `当前页标题：${input.currentSlide?.title || ""}`,
    `当前页内容：${input.currentSlide?.body || ""}`,
    `当前页备注：${input.currentSlide?.note || ""}`,
    "请你以老师口吻，为当前知识点做一个自然的开场讲解，控制在 80 到 140 字。",
    "要先解释眼前这一页，再顺滑带出这节课的主线。",
    slideSummary ? `整节课幻灯片：\n${slideSummary}` : "",
  ].filter(Boolean).join("\n");
}

function buildQuestionUserPrompt(input) {
  return [
    `当前知识点：${input.lessonContext?.lessonTitle || ""}`,
    `当前页标题：${input.lessonContext?.currentSlide?.title || ""}`,
    `当前页内容：${input.lessonContext?.currentSlide?.body || ""}`,
    `学生问题：${input.question || ""}`,
    "请先直接回答学生问题，再用一句话把学生带回当前这一页正在讲的核心点。",
    "控制在 120 到 220 字。",
  ].filter(Boolean).join("\n");
}

function buildMiniMaxRequest(config, messages) {
  return {
    model: config.model,
    system: buildSystemPrompt(),
    max_tokens: 600,
    temperature: 0.5,
    messages,
  };
}

function extractAssistantText(payload) {
  const blocks = Array.isArray(payload?.content) ? payload.content : [];
  return blocks
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text.trim())
    .filter(Boolean)
    .join("\n");
}

async function requestMiniMaxTeacher(config, messages) {
  const response = await config.fetchImpl(`${config.baseUrl.replace(/\/$/, "")}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": config.apiKey,
      Accept: "application/json",
    },
    body: JSON.stringify(buildMiniMaxRequest(config, messages)),
  });

  const raw = await response.text();
  let payload = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.error?.message || payload?.message || raw.trim() || `MiniMax teacher request failed with ${response.status}`);
  }

  if (payload?.base_resp?.status_code && payload.base_resp.status_code !== 0) {
    throw new Error(payload.base_resp.status_msg || "MiniMax teacher request returned an error.");
  }

  const text = extractAssistantText(payload);
  if (!text) {
    throw new Error("MiniMax teacher response did not include text content.");
  }

  return {
    text,
    assistantMessage: {
      role: "assistant",
      content: Array.isArray(payload.content) ? payload.content : [{ type: "text", text }],
    },
  };
}

export function createTeacherAgentService(options = {}) {
  const sessions = new Map();
  const config = getTeacherAgentConfig(options);

  const prepJobs = new Map();

  async function runTeacherPrepJob(job, input, config, options) {
    const { synthesizeSpeech } = options;
    const buildNarration = async ({ lessonTitle, currentSlide }) => {
      if (!hasMiniMaxCredentials(config)) {
        return { text: buildSlideFallbackNarration({ currentSlide, lessonTitle }), fallback: true };
      }
      const prompt = buildSlideNarrationPrompt({ lessonTitle, currentSlide });
      try {
        const response = await requestMiniMaxTeacher(config, [{ role: "user", content: prompt }]);
        return { text: response.text, fallback: false };
      } catch {
        return { text: buildSlideFallbackNarration({ currentSlide, lessonTitle }), fallback: true };
      }
    };

    const onProgress = ({ completedNarrationCount, completedAudioCount }) => {
      job.percent = computePrepPercent({
        completedNarrationCount,
        completedAudioCount,
        targetSlideCount: job.targetSlideCount,
      });
      if (completedAudioCount < job.targetSlideCount) {
        // Audio phase: narration is done, audio is being generated
        job.phaseLabel = `正在生成第 ${completedAudioCount + 1}/${job.targetSlideCount} 页讲解语音`;
      } else if (completedNarrationCount < job.targetSlideCount) {
        // Narration phase
        job.phaseLabel = `正在生成第 ${completedNarrationCount + 1}/${job.targetSlideCount} 页讲解文案`;
      } else {
        job.phaseLabel = `讲解生成完毕`;
      }
    };

    const result = await buildTeacherLessonPackage({
      slides: job.package.slides,
      lessonTitle: input.lessonTitle,
      buildNarration,
      synthesizeSpeech: synthesizeSpeech || (async ({ text }) => ({ audioUrl: "", backend: "browser", fallback: true })),
      onProgress,
    });

    job.package = { lessonId: input.lessonId, slides: result.slides };
    job.status = "ready";
    job.percent = 100;
    job.phaseLabel = "讲解生成完毕";
  }

  return {
    prepJobs,

    async startLessonPrep(input) {
      const jobId = createPrepJobId();
      const slides = clampPrepSlides(input.slides);
      const job = {
        jobId,
        lessonId: input.lessonId,
        status: "preparing",
        percent: 0,
        phaseLabel: "正在生成第 1/5 页讲解文案",
        targetSlideCount: slides.length,
        package: { lessonId: input.lessonId, slides },
        error: "",
      };
      prepJobs.set(jobId, job);
      void runTeacherPrepJob(job, input, config, options);
      return { jobId, status: job.status, percent: job.percent, targetSlideCount: job.targetSlideCount };
    },

    getLessonPrepStatus({ jobId }) {
      const job = prepJobs.get(jobId);
      if (!job) throw new Error(`Teacher prep job not found: ${jobId}`);
      return job;
    },

    async startSession(input) {
      const sessionId = createId();
      const record = {
        sessionId,
        lessonId: input.lessonId,
        knowledgePointId: input.knowledgePointId,
        messages: [],
        resumeAnchor: { slideIndex: 0 },
      };

      let openingNarration = buildOpeningNarration(input);
      if (hasMiniMaxCredentials(config)) {
        const openingPrompt = buildOpeningUserPrompt(input);
        try {
          const response = await requestMiniMaxTeacher(config, [
            { role: "user", content: openingPrompt },
          ]);
          openingNarration = response.text;
          record.messages = [
            { role: "user", content: openingPrompt },
            response.assistantMessage,
          ];
        } catch {
          openingNarration = buildOpeningNarration(input);
          record.messages = [];
        }
      }

      sessions.set(sessionId, record);

      return {
        sessionId,
        openingNarration,
        suggestedPrompts: ["换个例子讲讲", "这一步为什么这样做？"],
        tone: "warm-encouraging",
        avatarState: "speaking",
        resumeAnchor: { slideIndex: 0 },
      };
    },

    async askQuestion(input) {
      const session = sessions.get(input.sessionId);
      if (!session) {
        throw new Error(`Teacher session not found: ${input.sessionId}`);
      }

      let answer = buildFallbackAnswer(input);
      if (hasMiniMaxCredentials(config)) {
        const userPrompt = buildQuestionUserPrompt(input);
        const history = session.messages.length > 0 ? session.messages : [];
        try {
          const response = await requestMiniMaxTeacher(config, [
            ...history,
            { role: "user", content: userPrompt },
          ]);
          answer = response.text;
          session.messages = [
            ...history,
            { role: "user", content: userPrompt },
            response.assistantMessage,
          ];
        } catch {
          answer = buildFallbackAnswer(input);
          session.messages = [
            ...(input.messages || []),
            { role: "student", text: input.question },
            { role: "teacher", text: answer },
          ];
        }
      } else {
        session.messages = [
          ...(input.messages || []),
          { role: "student", text: input.question },
          { role: "teacher", text: answer },
        ];
      }

      session.resumeAnchor = input.resumeAnchor || session.resumeAnchor;

      return {
        answer,
        followUp: "你想让我再举一个生活里的例子吗？",
        shouldResumeLesson: true,
        resumeBridgeText: "我们回到这一页，再看老师刚才讲的关键句。",
        avatarState: "happy-feedback",
      };
    },

    async updateSlide(input) {
      const session = sessions.get(input.sessionId);
      if (!session) {
        throw new Error(`Teacher session not found: ${input.sessionId}`);
      }
      session.currentSlideIndex = input.slideIndex;
      session.currentSlide = input.currentSlide;

      let narration = buildSlideFallbackNarration(input);
      if (hasMiniMaxCredentials(config)) {
        const slidePrompt = buildSlideNarrationPrompt(input);
        try {
          const response = await requestMiniMaxTeacher(config, [
            { role: "user", content: slidePrompt },
          ]);
          narration = response.text;
        } catch {
          narration = buildSlideFallbackNarration(input);
        }
      }

      return { ok: true, slideIndex: input.slideIndex, narration };
    },
  };
}
