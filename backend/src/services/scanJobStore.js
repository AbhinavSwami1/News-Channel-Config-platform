const { v4: uuidv4 } = require('uuid');

// Simple in-memory job store. Fine for a single-instance internal tool.
// Jobs auto-expire after 30 min to avoid unbounded memory growth.
const jobs = new Map();
const EXPIRY_MS = 30 * 60 * 1000;

function createJob() {
  const id = uuidv4();
  jobs.set(id, {
    id,
    status: 'running', // running | done | error
    done: 0,
    total: 0,
    results: null,
    error: null,
    startedAt: Date.now()
  });
  scheduleCleanup(id);
  return id;
}

function updateProgress(id, done, total) {
  const job = jobs.get(id);
  if (!job) return;
  job.done = done;
  job.total = total;
}

function completeJob(id, results) {
  const job = jobs.get(id);
  if (!job) return;
  job.status = 'done';
  job.results = results;
}

function failJob(id, errorMessage) {
  const job = jobs.get(id);
  if (!job) return;
  job.status = 'error';
  job.error = errorMessage;
}

function getJob(id) {
  return jobs.get(id) || null;
}

function scheduleCleanup(id) {
  setTimeout(() => jobs.delete(id), EXPIRY_MS);
}

module.exports = { createJob, updateProgress, completeJob, failJob, getJob };
