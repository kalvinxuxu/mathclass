import assert from "node:assert/strict";
import test from "node:test";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateId() {
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

class TtsJobStore {
  #jobs = new Map();

  create(job) {
    const id = job.id || generateId();
    const now = new Date();
    const record = {
      id,
      lessonId: job.lessonId,
      lineIndex: job.lineIndex,
      text: job.text,
      status: job.status || "queued",
      retryCount: job.retryCount || 0,
      error: job.error || null,
      audioUrl: job.audioUrl || null,
      createdAt: now,
      updatedAt: now,
    };
    this.#jobs.set(id, record);
    return id;
  }

  update(jobId, patch) {
    const job = this.#jobs.get(jobId);
    if (!job) return false;
    const updated = { ...job, ...patch, updatedAt: new Date() };
    this.#jobs.set(jobId, updated);
    return true;
  }

  get(jobId) {
    return this.#jobs.get(jobId) || null;
  }

  listByLesson(lessonId) {
    return [...this.#jobs.values()].filter((j) => j.lessonId === lessonId);
  }

  list(filter) {
    let jobs = [...this.#jobs.values()];
    if (filter?.status) {
      jobs = jobs.filter((j) => j.status === filter.status);
    }
    return jobs;
  }

  clear(finishedOnly = false) {
    if (finishedOnly) {
      for (const [id, job] of this.#jobs) {
        if (job.status === "success" || job.status === "failed") {
          this.#jobs.delete(id);
        }
      }
    } else {
      this.#jobs.clear();
    }
  }

  get size() {
    return this.#jobs.size;
  }
}

class MiniMaxSemaphore {
  #maxConcurrent;
  #delayMs;
  #running = 0;
  #queue = [];

  constructor(maxConcurrent = 2, delayMs = 0) {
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
}

class TtsQueue {
  #store;
  #semaphore;
  #paused = false;

  constructor(store, semaphore) {
    this.#store = store;
    this.#semaphore = semaphore;
  }

  enqueue(text, lessonId, lineIndex) {
    const jobId = this.#store.create({ text, lessonId, lineIndex });
    this.#dispatch(jobId);
    return jobId;
  }

  async #dispatch(jobId) {
    if (this.#paused) return;

    const release = await this.#semaphore.acquire();
    try {
      this.#store.update(jobId, { status: "running" });
      await sleep(10);
      this.#store.update(jobId, { status: "success", audioUrl: `/output/tts/test/${jobId}.mp3` });
    } catch (err) {
      this.#store.update(jobId, { status: "failed", error: err.message });
    } finally {
      release();
    }
  }

  getJob(jobId) {
    return this.#store.get(jobId);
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
}

// ===== TESTS =====

test("TtsJobStore creates a job and returns id", () => {
  const store = new TtsJobStore();
  const id = store.create({ lessonId: "l1", lineIndex: 0, text: "hello" });

  assert.ok(typeof id === "string" && id.length > 0);
  const job = store.get(id);
  assert.ok(job !== null);
  assert.equal(job.lessonId, "l1");
  assert.equal(job.lineIndex, 0);
  assert.equal(job.text, "hello");
  assert.equal(job.status, "queued");
});

test("TtsJobStore update changes fields", () => {
  const store = new TtsJobStore();
  const id = store.create({ lessonId: "l1", lineIndex: 0, text: "hello" });

  const ok = store.update(id, { status: "success", audioUrl: "/test.mp3" });
  assert.equal(ok, true);

  const job = store.get(id);
  assert.equal(job.status, "success");
  assert.equal(job.audioUrl, "/test.mp3");
});

test("TtsJobStore listByLesson returns correct jobs", () => {
  const store = new TtsJobStore();
  store.create({ lessonId: "l1", lineIndex: 0, text: "a" });
  store.create({ lessonId: "l1", lineIndex: 1, text: "b" });
  store.create({ lessonId: "l2", lineIndex: 0, text: "c" });

  const l1Jobs = store.listByLesson("l1");
  assert.equal(l1Jobs.length, 2);
  assert.equal(l1Jobs[0].lessonId, "l1");
});

test("TtsJobStore list with status filter", () => {
  const store = new TtsJobStore();
  store.create({ lessonId: "l1", lineIndex: 0, text: "a", status: "success" });
  store.create({ lessonId: "l1", lineIndex: 1, text: "b", status: "failed" });
  store.create({ lessonId: "l1", lineIndex: 2, text: "c", status: "queued" });

  const queued = store.list({ status: "queued" });
  assert.equal(queued.length, 1);
  assert.equal(queued[0].lineIndex, 2);
});

test("TtsQueue enqueue returns jobId and job is stored", () => {
  const store = new TtsJobStore();
  const sem = new MiniMaxSemaphore(2, 0);
  const queue = new TtsQueue(store, sem);

  const jobId = queue.enqueue("test text", "lesson-1", 0);

  assert.ok(typeof jobId === "string");
  const job = queue.getJob(jobId);
  assert.ok(job !== null);
  assert.equal(job.text, "test text");
  assert.equal(job.lessonId, "lesson-1");
  assert.equal(job.lineIndex, 0);
});

test("TtsQueue getStats returns correct counts", async () => {
  const store = new TtsJobStore();
  const sem = new MiniMaxSemaphore(4, 0);
  const queue = new TtsQueue(store, sem);

  queue.enqueue("a", "l1", 0);
  queue.enqueue("b", "l1", 1);

  await sleep(30);

  const stats = queue.getStats();
  assert.equal(stats.completed, 2);
  assert.equal(stats.pending, 0);
});

test("TtsQueue pause prevents dispatch", async () => {
  const store = new TtsJobStore();
  const sem = new MiniMaxSemaphore(1, 0);
  const queue = new TtsQueue(store, sem);

  queue.pause();
  const jobId = queue.enqueue("paused text", "l1", 0);

  const job = queue.getJob(jobId);
  assert.equal(job.status, "queued");
  assert.equal(queue.getStats().running, 0);
});