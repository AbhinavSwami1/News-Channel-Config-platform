const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const clientsRepo = require('../db/repositories/clientsRepo');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const referenceRepo = require('../db/repositories/referenceSamplesRepo');

router.get('/:clientId/metadata-requirements', asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const clientCategories = await categoriesRepo.getCategoriesForClient(req.params.clientId);
  const categoryNames = clientCategories.map(c => c.category_name);

  const referenceByCategory = {};
  for (const name of categoryNames) {
    const rawRef = await referenceRepo.getReferenceSamplesByCategory(name);
    referenceByCategory[name] = rawRef.map(referenceRepo.toParsedView);
  }

  res.json({
    metadataRequirements: {
      client_id: client.id,
      metadata_language: client.metadata_language,
      hashtag_count: client.hashtag_count,
      keyword_count: client.keyword_count,
      descriptor_word_count: client.descriptor_word_count,
      metadata_style_notes: client.metadata_style_notes
    },
    referenceSamplesByCategory: referenceByCategory
  });
}));

router.put('/:clientId/metadata-requirements', asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const { hashtag_count, keyword_count, descriptor_word_count, metadata_style_notes } = req.body;
  const updated = await clientsRepo.updateClient(req.params.clientId, {
    hashtag_count: hashtag_count ?? client.hashtag_count,
    keyword_count: keyword_count ?? client.keyword_count,
    descriptor_word_count: descriptor_word_count ?? client.descriptor_word_count,
    metadata_style_notes: metadata_style_notes ?? client.metadata_style_notes
  });

  res.json({ client: updated });
}));

module.exports = router;

