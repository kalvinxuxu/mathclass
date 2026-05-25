async function readJsonOrThrow(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

export async function startTeacherSession(payload) {
  const response = await fetch("/api/teacher/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to start teacher session");
}

export async function askTeacher(payload) {
  const response = await fetch("/api/teacher/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to ask teacher");
}

export async function updateTeacherSlide(payload) {
  const response = await fetch("/api/teacher/slide", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to update teacher slide");
}

export async function startTeacherLessonPrep(payload) {
  const response = await fetch("/api/teacher/prep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(response, "Failed to start teacher lesson prep");
}

export async function getTeacherLessonPrepStatus(jobId) {
  const response = await fetch(`/api/teacher/prep/status?jobId=${encodeURIComponent(jobId)}`);
  return readJsonOrThrow(response, "Failed to load teacher lesson prep status");
}