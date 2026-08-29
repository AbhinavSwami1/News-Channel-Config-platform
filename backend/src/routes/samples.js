const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const samplesRepo = require('../db/repositories/samplesRepo');
const { analyzeYoutubeUrl } = require('../services/youtubeExtractor');
const requireAuth = require('../middleware/requireAuth');
const { logAction } = require('../services/activityLogger');

router.get('/:categoryId/samples', requireAuth, asyncHandler(async (req, res) => {
  const category = await categoriesRepo.getCategoryById(req.params.categoryId);
  if (!category) throw new AppError('Category not found', 404);

  const rawSamples = await samplesRepo.getSamplesForCategory(req.params.categoryId);
  const samples = rawSamples.map(samplesRepo.toEffectiveView);
  res.json({ samples });
}));

router.post('/:categoryId/samples', requireAuth, asyncHandler(async (req, res) => {
  const category = await categoriesRepo.getCategoryById(req.params.categoryId);
  if (!category) throw new AppError('Category not found', 404);

  const { youtube_url } = req.body;
  if (!youtube_url || !youtube_url.trim()) {
    throw new AppError('youtube_url is required', 400);
  }

  let sample = await samplesRepo.createSample(req.params.categoryId, youtube_url.trim());
  const result = await analyzeYoutubeUrl(youtube_url.trim());
  sample = await samplesRepo.updateSampleExtraction(sample.id, {
    status: result.status,
    videoId: result.videoId,
    extractedData: result.data
  });

  logAction(req, {
    action: 'sample.added',
    entityType: 'sample',
    entityId: sample.id,
    clientId: category.client_id,
    details: { category_name: category.category_name, youtube_url: youtube_url.trim(), title: result.data?.title }
  });

  res.status(201).json({ sample: samplesRepo.toEffectiveView(sample) });
}));

router.post('/samples/:id/reanalyze', requireAuth, asyncHandler(async (req, res) => {
  const existing = await samplesRepo.getSampleById(req.params.id);
  if (!existing) throw new AppError('Sample not found', 404);

  const category = await categoriesRepo.getCategoryById(existing.category_id);
  const result = await analyzeYoutubeUrl(existing.youtube_url);
  const updated = await samplesRepo.updateSampleExtraction(existing.id, {
    status: result.status,
    videoId: result.videoId,
    extractedData: result.data
  });

  logAction(req, { action: 'sample.reanalyzed', entityType: 'sample', entityId: updated.id, clientId: category?.client_id, details: { youtube_url: existing.youtube_url } });
  res.json({ sample: samplesRepo.toEffectiveView(updated) });
}));

router.put('/samples/:id/overrides', requireAuth, asyncHandler(async (req, res) => {
  const existing = await samplesRepo.getSampleById(req.params.id);
  if (!existing) throw new AppError('Sample not found', 404);

  const category = await categoriesRepo.getCategoryById(existing.category_id);
  const updated = await samplesRepo.updateSampleOverrides(existing.id, req.body || {});
  logAction(req, { action: 'sample.edited', entityType: 'sample', entityId: updated.id, clientId: category?.client_id, details: { fields: Object.keys(req.body || {}) } });
  res.json({ sample: samplesRepo.toEffectiveView(updated) });
}));

router.delete('/samples/:id', requireAuth, asyncHandler(async (req, res) => {
  const existing = await samplesRepo.getSampleById(req.params.id);
  if (!existing) throw new AppError('Sample not found', 404);

  const category = await categoriesRepo.getCategoryById(existing.category_id);
  await samplesRepo.deleteSample(req.params.id);
  logAction(req, { action: 'sample.removed', entityType: 'sample', entityId: req.params.id, clientId: category?.client_id, details: { youtube_url: existing.youtube_url } });
  res.json({ success: true });
}));

module.exports = router;

