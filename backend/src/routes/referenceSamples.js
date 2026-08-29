const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const config = require('../config');
const referenceRepo = require('../db/repositories/referenceSamplesRepo');

router.get('/', asyncHandler(async (req, res) => {
  const { category } = req.query;
  const rows = category
    ? await referenceRepo.getReferenceSamplesByCategory(category)
    : await referenceRepo.getAllReferenceSamples();
  res.json({ referenceSamples: rows.map(referenceRepo.toParsedView) });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { category_name, label, reference_data } = req.body;
  if (!category_name || !config.categories.includes(category_name)) {
    throw new AppError(`category_name must be one of: ${config.categories.join(', ')}`, 400);
  }
  const created = await referenceRepo.createReferenceSample({ category_name, label, reference_data });
  res.status(201).json({ referenceSample: referenceRepo.toParsedView(created) });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const existing = await referenceRepo.getReferenceSampleById(req.params.id);
  if (!existing) throw new AppError('Reference sample not found', 404);
  const updated = await referenceRepo.updateReferenceSample(req.params.id, req.body);
  res.json({ referenceSample: referenceRepo.toParsedView(updated) });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const existing = await referenceRepo.getReferenceSampleById(req.params.id);
  if (!existing) throw new AppError('Reference sample not found', 404);
  await referenceRepo.deleteReferenceSample(req.params.id);
  res.json({ success: true });
}));

module.exports = router;

