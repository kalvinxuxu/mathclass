/**
 * Job Manager
 *
 * Provides job enqueueing with deduplication by resourceKey.
 * Jobs are processed asynchronously by registered handlers.
 */

import { JOB_STATUS } from "./job-types.js";
import { JobStore } from "./job-store.js";

/**
 * Create a job manager instance
 * @param {Object} options
 * @param {Object} options.handlers - Map of jobType to handler function
 * @param {JobStore} options.store - Optional custom store instance
 */
export function createJobManager({ handlers = {}, store = new JobStore() }) {
  const jobStore = store;

  /**
   * Enqueue a job for processing
   * Returns existing job if resourceKey already has an active job (dedupe)
   */
  async function enqueue({ jobType, resourceKey, input, priority = "normal" }) {
    // Check for existing active job (dedupe)
    const existing = jobStore.findByResourceKey(resourceKey);
    if (existing && existing.status !== JOB_STATUS.FAILED) {
      return existing;
    }

    // Create new queued job
    const job = jobStore.createQueuedJob({ jobType, resourceKey, input, priority });

    // Dispatch to handler asynchronously (fire and forget)
    dispatchJob(job).catch((err) => {
      console.error(`Job ${job.jobId} failed:`, err.message);
      jobStore.markFailed(job.jobId, err);
    });

    return job;
  }

  /**
   * Dispatch job to appropriate handler
   */
  async function dispatchJob(job) {
    const handler = handlers[job.jobType];
    if (!handler) {
      throw new Error(`No handler registered for job type: ${job.jobType}`);
    }

    jobStore.markRunning(job.jobId);

    const result = await handler({ input: job.input });
    jobStore.markSuccess(job.jobId, result);
    return result;
  }

  /**
   * Get job by jobId
   */
  function getJob(jobId) {
    return jobStore.get(jobId);
  }

  /**
   * Get job by resourceKey
   */
  function getJobByResourceKey(resourceKey) {
    return jobStore.findByResourceKey(resourceKey);
  }

  return {
    enqueue,
    getJob,
    getJobByResourceKey,
  };
}