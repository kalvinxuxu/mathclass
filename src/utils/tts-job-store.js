function generateId() {
  return `tts-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export class TtsJobStore {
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