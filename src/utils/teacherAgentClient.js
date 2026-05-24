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