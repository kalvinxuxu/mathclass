function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function withRetry(fetchFn, options) {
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
        (e.code === "ETIMEDOUT" || e.code === "ENOTFOUND")
      );
    }

    if (!isRetryable || attemptNumber >= maxRetries) {
      throw error;
    }

    const delay = Math.min(
      initialDelayMs * Math.pow(backoffMultiplier, attemptNumber - 1),
      maxDelayMs
    );
    onRetry?.(attemptNumber, error, delay);
    await sleep(delay);
    return attempt(attemptNumber + 1);
  }

  return attempt(1);
}

export class MiniMaxSemaphore {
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