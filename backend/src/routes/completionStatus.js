const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const { computeCompletionStatus } = require('../services/completionStatus');
const clientsRepo = require('../db/repositories/clientsRepo');

// GET /api/clients/:clientId/status - full completion breakdown
router.get('/:clientId/status', asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const status = await computeCompletionStatus(req.params.clientId);
  res.json({ status });
}));

module.exports = router;

