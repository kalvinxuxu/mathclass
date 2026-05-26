import assert from "node:assert/strict";
import test from "node:test";

import {
  checkBackendHealth,
  getBackendHealthMessage,
  parseBackendHealthPayload,
} from "../src/utils/backendHealth.js";

test("parseBackendHealthPayload returns unavailable for non-ok payloads", () => {
  assert.deepEqual(parseBackendHealthPayload(null), {
    available: false,
    message: "后端服务未启动。",
  });

  assert.deepEqual(parseBackendHealthPayload({ ok: false }), {
    available: false,
    message: "后端服务未启动。",
  });
});

test("parseBackendHealthPayload returns available for ok payload", () => {
  assert.deepEqual(parseBackendHealthPayload({ ok: true, port: 3000 }), {
    available: true,
    message: "",
  });
});

test("getBackendHealthMessage returns the startup warning copy", () => {
  assert.equal(
    getBackendHealthMessage(),
    "后端服务未启动。语音、图片、AI 内容生成不可用。",
  );
});

test("checkBackendHealth returns available on ok response", async () => {
  const result = await checkBackendHealth(async () => ({
    ok: true,
    async json() {
      return { ok: true, port: 3000 };
    },
  }));

  assert.deepEqual(result, {
    available: true,
    message: "",
  });
});

test("checkBackendHealth returns warning when request fails", async () => {
  const result = await checkBackendHealth(async () => {
    throw new Error("network down");
  });

  assert.deepEqual(result, {
    available: false,
    message: "后端服务未启动。语音、图片、AI 内容生成不可用。",
  });
});
