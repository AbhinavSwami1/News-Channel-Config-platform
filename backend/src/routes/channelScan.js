const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const config = require('../config');
const requireAuth = require('../middleware/requireAuth');
const { scanChannelWithGemini } = require('../services/channelScanner');
const jobStore = require('../services/scanJobStore');
const referenceThumbnailsRepo = require('../db/repositories/referenceThumbnailsRepo');

function groupByCategory(results) {
  const grouped = {};
  for (const v of results) {
    const key = v.suggested_category || 'Unmatched';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(v);
  }
  return grouped;
}

// POST /api/channel-scan  { channel_url, client_id? } — starts the scan, returns immediately with a job_id
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const { channel_url, client_id } = req.body;
  if (!channel_url || !channel_url.trim()) {
    throw new AppError('channel_url is required', 400);
  }

  const jobId = jobStore.createJob();
  console.log(`[gemini-scan] job ${jobId} started for: ${channel_url.trim()}`);

  // Fire and forget -- runs in background, frontend polls GET /:jobId for progress
  (async () => {
    try {
      const onProgress = (done, total) => {
        jobStore.updateProgress(jobId, done, total);
        console.log(`[gemini-scan] job ${jobId}: ${done}/${total} batches done`);
      };
      const results = await scanChannelWithGemini(channel_url.trim(), config.categories, onProgress);
      jobStore.completeJob(jobId, { videos: results, groupedByCategory: groupByCategory(results), total_analyzed: results.length });
      console.log(`[gemini-scan] job ${jobId} finished, ${results.length} items`);

      // If this scan is tied to a client, save the most recent videos/shorts as
      // reference thumbnails (approximation of "last 15 days" -- see note above).
      if (client_id) {
        try {
          await referenceThumbnailsRepo.upsertThumbnails(client_id, results);
          console.log(`[gemini-scan] job ${jobId}: saved ${results.length} reference thumbnails for client ${client_id}`);
        } catch (thumbErr) {
          console.log(`[gemini-scan] job ${jobId}: failed to save reference thumbnails: ${thumbErr.message}`);
        }
      }
    } catch (err) {
      jobStore.failJob(jobId, err.message);
      console.log(`[gemini-scan] job ${jobId} failed: ${err.message}`);
    }
  })();

  res.json({ job_id: jobId });
}));

// GET /api/channel-scan/:jobId — poll for progress/result
router.get('/:jobId', requireAuth, asyncHandler(async (req, res) => {
  const job = jobStore.getJob(req.params.jobId);
  if (!job) throw new AppError('Scan job not found or expired', 404);
  res.json({
    status: job.status,
    done: job.done,
    total: job.total,
    error: job.error,
    ...(job.status === 'done' ? job.results : {})
  });
}));

module.exports = router;
