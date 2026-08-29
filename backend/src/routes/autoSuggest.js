const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const requireAuth = require('../middleware/requireAuth');
const clientsRepo = require('../db/repositories/clientsRepo');
const { computeAutoSuggestions } = require('../services/autoSuggest');
const { suggestDynamicValues } = require('../services/geminiDynamicValues');

router.get('/:clientId/auto-suggest', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const result = await computeAutoSuggestions(req.params.clientId);
  res.json(result);
}));

// GET /api/clients/:clientId/suggest-dynamic-values -- AI-powered, uses Gemini
router.get('/:clientId/suggest-dynamic-values', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const result = await suggestDynamicValues(req.params.clientId, client.name);
  res.json(result);
}));

module.exports = router;

