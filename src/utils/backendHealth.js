export function getBackendHealthMessage() {
  return "后端服务未启动。语音、图片、AI 内容生成不可用。";
}

export function parseBackendHealthPayload(payload) {
  if (!payload || payload.ok !== true) {
    return {
      available: false,
      message: "后端服务未启动。",
    };
  }

  return {
    available: true,
    message: "",
  };
}

export async function checkBackendHealth(fetchImpl = fetch) {
  try {
    const response = await fetchImpl("/api/health");
    if (!response.ok) {
      return {
        available: false,
        message: getBackendHealthMessage(),
      };
    }

    const payload = await response.json();
    const parsed = parseBackendHealthPayload(payload);
    return {
      available: parsed.available,
      message: parsed.available ? "" : getBackendHealthMessage(),
    };
  } catch {
    return {
      available: false,
      message: getBackendHealthMessage(),
    };
  }
}
