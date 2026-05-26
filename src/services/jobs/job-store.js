/**
 * In-memory Job Store
 *
 * Stores job state and provides deduplication by resourceKey.
 * Jobs are kept in memory for the lifetime of the process.
 */

import { JOB_STATUS } from "./job-types.js";

let idCounter = 0;

function generateJobId() {
  return `job-${Date.now()}-${++idCounter}`;
}

export class JobStore {
  #jobs = new Map();
  #resourceIndex = new Map();

  /**
   * Create a new queued job
   */
  createQueuedJob({ jobType, resourceKey, input, priority = "normal" }) {
    const jobId = generateJobId();
    const job = {
      jobId,
      jobType,
      resourceKey,
      input,
      priority,
      status: JOB_STATUS.QUEUED,
      attemptCount: 0,
      result: null,
      error: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.#jobs.set(jobId, job);
    this.#resourceIndex.set(resourceKey, jobId);
    return job;
  }

  /**
   * Find a job by its jobId
   */
  get(jobId) {
    return this.#jobs.get(jobId) || null;
  }

  /**
   * Find job by resourceKey
   */
  findByResourceKey(resourceKey) {
    const jobId = this.#resourceIndex.get(resourceKey);
    if (!jobId) return null;
    return this.#jobs.get(jobId) || null;
  }

  /**
   * Check if a resourceKey already has a non-failed job
   */
  hasActiveJob(resourceKey) {
    const job = this.findByResourceKey(resourceKey);
    if (!job) return false;
    return job.status !== JOB_STATUS.FAILED;
  }

  /**
   * Update job status to running
   */
  markRunning(jobId) {
    const job = this.#jobs.get(jobId);
    if (!job) return null;
    job.status = JOB_STATUS.RUNNING;
    job.attemptCount += 1;
    job.updatedAt = Date.now();
    return job;
  }

  /**
   * Update job status to success with result
   */
  markSuccess(jobId, result) {
    const job = this.#jobs.get(jobId);
    if (!job) return null;
    job.status = JOB_STATUS.SUCCESS;
    job.result = result;
    job.updatedAt = Date.now();
    return job;
  }

  /**
   * Update job status to failed with error
   */
  markFailed(jobId, error) {
    const job = this.#jobs.get(jobId);
    if (!job) return null;
    job.status = JOB_STATUS.FAILED;
    job.error = error instanceof Error ? error.message : String(error);
    job.updatedAt = Date.now();
    return job;
  }

  /**
   * List all jobs
   */
  listAll() {
    return Array.from(this.#jobs.values());
  }

  /**
   * List jobs by type
   */
  listByType(jobType) {
    return Array.from(this.#jobs.values()).filter((j) => j.jobType === jobType);
  }

  /**
   * Serialize store state
   */
  toJSON() {
    return {
      jobs: Array.from(this.#jobs.values()),
    };
  }

  /**
   * Restore store from serialized state
   */
  static fromJSON(snapshot = { jobs: [] }) {
    const store = new JobStore();
    for (const job of snapshot.jobs) {
      store.#jobs.set(job.jobId, job);
      store.#resourceIndex.set(job.resourceKey, job.jobId);
    }
    return store;
  }
}