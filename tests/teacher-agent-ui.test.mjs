import assert from "node:assert/strict";
import test from "node:test";

test("playTeacherSpeech uses server tts audio when available", async () => {
  const oldFetch = globalThis.fetch;
  const oldAudio = globalThis.Audio;

  const calls = [];
  let played = 0;

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      json: async () => ({ audioUrl: "data:audio/mpeg;base64,AAA" }),
    };
  };

  globalThis.Audio = class FakeAudio {
    constructor(src) {
      this.src = src;
    }

    play() {
      played += 1;
      return Promise.resolve();
    }
  };

  try {
    const { playTeacherSpeech } = await import("../src/main.js");
    await playTeacherSpeech("老师开始讲解");

    assert.equal(calls[0].url, "/api/tts/speak");
    assert.equal(JSON.parse(calls[0].options.body).text, "老师开始讲解");
    assert.equal(played, 1);
  } finally {
    globalThis.fetch = oldFetch;
    globalThis.Audio = oldAudio;
  }
});
