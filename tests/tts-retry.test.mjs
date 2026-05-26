import assert from "node:assert/strict";
import test from "node:test";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withRetry(fetchFn, options) {
  const {
    maxRetries = 3,
    initialDelayMs = 500,
    maxDelayMs = 10000,
    backoffMultiplier = 2,
    retryOn = [429, 500, 502, 503, 504],
    onRetry,
  } = options || {};

  async function attempt(attemptNumber) {
    let result;
    let error;
    let isRetryable = false;

    try {
      result = await fetchFn();
      return result;
    } catch (e) {
      error = e;
      isRetryable = e instanceof Error && (
        e.message?.includes?.("429") ||
        e.message?.includes?.("rate limit") ||
        (e.status && retryOn.includes(e.status)) ||
        (e.code === 'ETIMEDOUT' || e.code === 'ENOTFOUND')
      );
    }

    if (!isRetryable || attemptNumber >= maxRetries) {
      throw error;
    }

    const delay = Math.min(initialDelayMs * Math.pow(backoffMultiplier, attemptNumber - 1), maxDelayMs);
    onRetry?.(attemptNumber, error, delay);
    await sleep(delay);
    return attempt(attemptNumber + 1);
  }

  return attempt(1);
}

class MiniMaxSemaphore {
  #maxConcurrent;
  #delayMs;
  #running = 0;
  #queue = [];

  constructor(maxConcurrent = 2, delayMs = 150) {
    this.#maxConcurrent = maxConcurrent;
    this.#delayMs = delayMs;
  }

  async acquire() {
    if (this.#running < this.#maxConcurrent) {
      this.#running++;
      if (this.#delayMs > 0) {
        await sleep(this.#delayMs);
      }
      return () => this.#release();
    }

    return new Promise((resolve) => {
      this.#queue.push(() => {
        this.#running++;
        resolve(() => this.#release());
      });
    });
  }

  #release() {
    this.#running--;
    const next = this.#queue.shift();
    if (next) {
      next();
    }
  }

  async withLock(fn) {
    const release = await this.acquire();
    try {
      return await fn();
    } finally {
      release();
    }
  }

  get running() {
    return this.#running;
  }

  get queued() {
    return this.#queue.length;
  }
}

test("withRetry succeeds on first attempt", async () => {
  let callCount = 0;
  const fn = () => {
    callCount++;
    return Promise.resolve("success");
  };

  const result = await withRetry(fn, { maxRetries: 3 });

  assert.equal(result, "success");
  assert.equal(callCount, 1);
});

test("withRetry retries on 429 and eventually succeeds", async () => {
  let callCount = 0;
  const fn = async () => {
    callCount++;
    if (callCount < 3) {
      const err = new Error("rate limit exceeded");
      err.status = 429;
      throw err;
    }
    return "success";
  };

  const result = await withRetry(fn, { maxRetries: 3, initialDelayMs: 10 });

  assert.equal(result, "success");
  assert.equal(callCount, 3);
});

test("withRetry retries on 5xx and eventually succeeds", async () => {
  let callCount = 0;
  const fn = async () => {
    callCount++;
    if (callCount < 2) {
      const err = new Error("Service Unavailable");
      err.status = 503;
      throw err;
    }
    return "ok";
  };

  const result = await withRetry(fn, { maxRetries: 3, initialDelayMs: 10 });

  assert.equal(result, "ok");
  assert.equal(callCount, 2);
});

test("withRetry throws after max retries exceeded", async () => {
  let callCount = 0;
  const fn = async () => {
    callCount++;
    const err = new Error("Server Error");
    err.status = 503;
    throw err;
  };

  await assert.rejects(
    async () => await withRetry(fn, { maxRetries: 3, initialDelayMs: 10 }),
    /Server Error/
  );

  assert.equal(callCount, 3);
});

test("MiniMaxSemaphore allows concurrent operations up to limit", async () => {
  const sem = new MiniMaxSemaphore(2, 0);
  let concurrent = 0;
  let maxConcurrentSeen = 0;

  const tasks = [];
  for (let i = 0; i < 4; i++) {
    tasks.push(
      sem.withLock(async () => {
        concurrent++;
        if (concurrent > maxConcurrentSeen) {
          maxConcurrentSeen = concurrent;
        }
        await sleep(20);
        concurrent--;
      })
    );
  }

  await Promise.all(tasks);

  assert.equal(maxConcurrentSeen, 2);
});

test("MiniMaxSemaphore blocks when at capacity", async () => {
  const sem = new MiniMaxSemaphore(1, 0);
  let started = 0;
  let released = 0;

  const release1 = await sem.acquire();
  started++;

  const p2 = sem.acquire().then((release2) => {
    started++;
    release2();
  });

  await sleep(30);

  release1();

  await p2;

  assert.equal(started, 2);
});

test("MiniMaxSemaphore rate limit delay is applied", async () => {
  const sem = new MiniMaxSemaphore(2, 30);
  let startTime;

  const release = await sem.acquire();
  startTime = Date.now();
  release();

  await sleep(5);

  const release2 = await sem.acquire();
  const elapsed = Date.now() - startTime;
  release2();

  assert.ok(elapsed >= 25, `Expected >= 25ms, got ${elapsed}ms`);
});

test("withRetry does not retry on 400 bad request", async () => {
  let callCount = 0;
  const fn = async () => {
    callCount++;
    const err = new Error("Bad Request");
    err.status = 400;
    throw err;
  };

  await assert.rejects(
    async () => await withRetry(fn, { maxRetries: 3 }),
    /Bad Request/
  );

  assert.equal(callCount, 1);
});

test("MiniMaxSemaphore reports correct running count", async () => {
  const sem = new MiniMaxSemaphore(3, 0);

  assert.equal(sem.running, 0);

  const release1 = await sem.acquire();
  assert.equal(sem.running, 1);

  const release2 = await sem.acquire();
  assert.equal(sem.running, 2);

  release1();
  assert.equal(sem.running, 1);

  release2();
  assert.equal(sem.running, 0);
});

test("MiniMaxSemaphore reports correct queue depth", async () => {
  const sem = new MiniMaxSemaphore(1, 0);

  const release1 = await sem.acquire();
  assert.equal(sem.queued, 0);

  const p2 = sem.acquire();
  const p3 = sem.acquire();

  assert.equal(sem.queued, 2);

  release1();

  await p3;

  assert.equal(sem.queued, 0);
});