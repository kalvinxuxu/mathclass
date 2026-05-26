import { MiniMaxSemaphore } from "./tts-fetch.js";
import { TtsJobStore } from "./tts-job-store.js";

const DEFAULT_CONCURRENCY = 2;
const DEFAULT_DELAY_MS = 150;

export class TtsQueue {
  #store;
  #semaphore;
  #paused = false;
  #highPriorityQueue = [];
  #lowPriorityQueue = [];

  constructor(options = {}) {
    this.#store = new TtsJobStore();
    const maxConcurrent = options.maxConcurrent ?? DEFAULT_CONCURRENCY;
    const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
    this.#semaphore = new MiniMaxSemaphore(maxConcurrent, delayMs);
  }

  enqueue(text, lessonId, lineIndex, priority = "low") {
    const jobId = this.#store.create({ text, lessonId, lineIndex, priority });
    if (priority === "high") {
      this.#highPriorityQueue.push(jobId);
    } else {
      this.#lowPriorityQueue.push(jobId);
    }
    this.#dispatch(jobId);
    return jobId;
  }

  async #dispatch(jobId) {
    if (this.#paused) return;

    const release = await this.#semaphore.acquire();
    try {
      this.#store.update(jobId, { status: "running" });
    } catch (err) {
      this.#store.update(jobId, { status: "failed", error: err.message });
    } finally {
      release();
    }
  }

  getJob(jobId) {
    return this.#store.get(jobId);
  }

  listByLesson(lessonId) {
    return this.#store.listByLesson(lessonId);
  }

  getStats() {
    const jobs = this.#store.list();
    return {
      pending: jobs.filter((j) => j.status === "queued").length,
      running: jobs.filter((j) => j.status === "running").length,
      completed: jobs.filter((j) => j.status === "success").length,
      failed: jobs.filter((j) => j.status === "failed").length,
    };
  }

  pause() {
    this.#paused = true;
  }

  resume() {
    this.#paused = false;
  }

  get store() {
    return this.#store;
  }
}

// Singleton instance
let globalQueue = null;

export function getGlobalTtsQueue() {
  if (!globalQueue) {
    globalQueue = new TtsQueue();
  }
  return globalQueue;
}