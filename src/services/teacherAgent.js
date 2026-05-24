function createId() {
  return `teacher-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildOpeningNarration(input) {
  const { lessonTitle, lessonFocus, currentSlide } = input;
  return `今天我们先来学"${lessonTitle}"。这一页最重要的是：${lessonFocus}。${currentSlide?.body || ""}`.trim();
}

function buildAnswer(input) {
  const { question = "", lessonContext } = input;
  return {
    answer: `你问得很好。围绕"${lessonContext.lessonTitle}"，我们先抓住关键：${question.includes("为什么") ? "因为只有平均分，分出来的每一份才一样大，分数才有确定意义。" : "这和当前知识点的核心定义有关。"}`,
    followUp: "你想让我再举一个生活里的例子吗？",
    shouldResumeLesson: true,
    resumeBridgeText: "我们回到这一页，再看老师刚才讲的关键句。",
    avatarState: "happy-feedback",
  };
}

export function createTeacherAgentService() {
  const sessions = new Map();

  return {
    startSession(input) {
      const sessionId = createId();
      const record = {
        sessionId,
        lessonId: input.lessonId,
        knowledgePointId: input.knowledgePointId,
        messages: [],
        resumeAnchor: { slideIndex: 0 },
      };
      sessions.set(sessionId, record);
      return {
        sessionId,
        openingNarration: buildOpeningNarration(input),
        suggestedPrompts: ["换个例子讲讲", "这一步为什么这样做？"],
        tone: "warm-encouraging",
        avatarState: "speaking",
        resumeAnchor: { slideIndex: 0 },
      };
    },
    askQuestion(input) {
      const session = sessions.get(input.sessionId);
      if (!session) {
        throw new Error(`Teacher session not found: ${input.sessionId}`);
      }
      // Use passed messages as base, append new student question and teacher answer
      const allMessages = [...(input.messages || []), { role: "student", text: input.question }];
      const result = buildAnswer({ ...input, question: input.question });
      allMessages.push({ role: "teacher", text: result.answer });
      session.messages = allMessages;
      session.resumeAnchor = input.resumeAnchor || session.resumeAnchor;
      return result;
    },
  };
}