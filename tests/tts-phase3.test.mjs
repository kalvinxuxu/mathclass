import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";

function computeTextHash(text, voice, speed, emotion) {
  const input = JSON.stringify({ text, voice, speed, emotion });
  return createHash("sha256").update(input).digest("hex").slice(0, 16);
}

class TtsHashCache {
  #index = new Map();

  get(text, voice, speed, emotion) {
    const hash = computeTextHash(text, voice, speed, emotion);
    const entry = this.#index.get(hash);
    return entry?.audioPath || null;
  }

  set(text, voice, speed, emotion, audioPath) {
    const hash = computeTextHash(text, voice, speed, emotion);
    this.#index.set(hash, { audioPath, setAt: Date.now() });
  }

  has(text, voice, speed, emotion) {
    return this.get(text, voice, speed, emotion) !== null;
  }

  clear() {
    this.#index.clear();
  }

  get size() {
    return this.#index.size;
  }
}

class TtsProvider {
  #primary;
  #fallbacks;

  constructor(primaryFn, fallbackFns = []) {
    this.#primary = primaryFn;
    this.#fallbacks = fallbackFns;
  }

  async synthesize(text) {
    try {
      return await this.#primary(text);
    } catch (primaryErr) {
      const isRetryable =
        primaryErr.status === 429 ||
        primaryErr.status === 503 ||
        primaryErr.message?.includes?.("timeout");

      if (!isRetryable) {
        throw primaryErr;
      }

      for (const fallback of this.#fallbacks) {
        try {
          return await fallback(text);
        } catch {
          // try next fallback
        }
      }

      throw primaryErr;
    }
  }
}

// ===== TESTS =====

test("computeTextHash returns same hash for same inputs", () => {
  const h1 = computeTextHash("hello", "female-yu", 0.96, "calm");
  const h2 = computeTextHash("hello", "female-yu", 0.96, "calm");
  assert.equal(h1, h2);
});

test("computeTextHash returns different hash for different text", () => {
  const h1 = computeTextHash("hello", "female-yu", 0.96, "calm");
  const h2 = computeTextHash("world", "female-yu", 0.96, "calm");
  assert.notEqual(h1, h2);
});

test("computeTextHash returns different hash for different voice", () => {
  const h1 = computeTextHash("hello", "female-yu", 0.96, "calm");
  const h2 = computeTextHash("hello", "male-qn", 0.96, "calm");
  assert.notEqual(h1, h2);
});

test("computeTextHash returns different hash for different speed", () => {
  const h1 = computeTextHash("hello", "female-yu", 0.96, "calm");
  const h2 = computeTextHash("hello", "female-yu", 1.2, "calm");
  assert.notEqual(h1, h2);
});

test("computeTextHash returns different hash for different emotion", () => {
  const h1 = computeTextHash("hello", "female-yu", 0.96, "calm");
  const h2 = computeTextHash("hello", "female-yu", 0.96, "happy");
  assert.notEqual(h1, h2);
});

test("TtsHashCache get returns null on miss", () => {
  const cache = new TtsHashCache();
  assert.equal(cache.get("hello", "female-yu", 0.96, "calm"), null);
});

test("TtsHashCache set and get returns path", () => {
  const cache = new TtsHashCache();
  cache.set("hello", "female-yu", 0.96, "calm", "/path/to/audio.mp3");
  assert.equal(cache.get("hello", "female-yu", 0.96, "calm"), "/path/to/audio.mp3");
});

test("TtsHashCache has returns correct boolean", () => {
  const cache = new TtsHashCache();
  assert.equal(cache.has("hello", "female-yu", 0.96, "calm"), false);
  cache.set("hello", "female-yu", 0.96, "calm", "/path/to/audio.mp3");
  assert.equal(cache.has("hello", "female-yu", 0.96, "calm"), true);
});

test("TtsHashCache clear removes all entries", () => {
  const cache = new TtsHashCache();
  cache.set("a", "v", 1, "e", "/a.mp3");
  cache.set("b", "v", 1, "e", "/b.mp3");
  assert.equal(cache.size, 2);
  cache.clear();
  assert.equal(cache.size, 0);
});

test("TtsProvider primary success returns result", async () => {
  let called = false;
  const provider = new TtsProvider(async (text) => {
    called = true;
    return { audioHex: "abc123" };
  }, []);

  const result = await provider.synthesize("hello");
  assert.equal(called, true);
  assert.equal(result.audioHex, "abc123");
});

test("TtsProvider falls back when primary returns 429", async () => {
  let callCount = 0;
  const provider = new TtsProvider(
    async (text) => {
      callCount++;
      if (callCount === 1) {
        const err = new Error("rate limit");
        err.status = 429;
        throw err;
      }
      return { audioHex: "fallback-hex" };
    },
    [async (text) => ({ audioHex: "fallback-hex" })]
  );

  // Primary fails once (withRetry handles retries, not TtsProvider)
  // Then fallback is tried and succeeds
  const result = await provider.synthesize("hello");
  assert.equal(result.audioHex, "fallback-hex");
  assert.equal(callCount, 1);
});

test("TtsProvider falls back when primary returns 503", async () => {
  let callCount = 0;
  const provider = new TtsProvider(
    async (text) => {
      callCount++;
      if (callCount === 1) {
        const err = new Error("Service Unavailable");
        err.status = 503;
        throw err;
      }
      return { audioHex: "fallback-hex" };
    },
    [async (text) => ({ audioHex: "fallback-hex" })]
  );

  const result = await provider.synthesize("hello");
  assert.equal(result.audioHex, "fallback-hex");
});

test("TtsProvider does not fall back on 400", async () => {
  const provider = new TtsProvider(
    async (text) => {
      const err = new Error("Bad Request");
      err.status = 400;
      throw err;
    },
    [async (text) => ({ audioHex: "fallback-hex" })]
  );

  await assert.rejects(async () => await provider.synthesize("hello"), /Bad Request/);
});

test("TtsProvider throws when all providers fail", async () => {
  const provider = new TtsProvider(
    async (text) => {
      const err = new Error("rate limit");
      err.status = 429;
      throw err;
    },
    [
      async (text) => {
        const err = new Error("fallback failed");
        err.status = 503;
        throw err;
      },
    ]
  );

  await assert.rejects(async () => await provider.synthesize("hello"), /rate limit/);
});

test("TtsHashCache different params produce different entries", () => {
  const cache = new TtsHashCache();
  cache.set("hello", "female-yu", 0.96, "calm", "/a.mp3");
  cache.set("hello", "female-yu", 0.96, "happy", "/b.mp3");

  assert.equal(cache.get("hello", "female-yu", 0.96, "calm"), "/a.mp3");
  assert.equal(cache.get("hello", "female-yu", 0.96, "happy"), "/b.mp3");
  assert.equal(cache.size, 2);
});