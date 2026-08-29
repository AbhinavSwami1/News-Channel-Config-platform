const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const requireAuth = require('../middleware/requireAuth');
const clientsRepo = require('../db/repositories/clientsRepo');
const { buildClientConfig, streamClientExportZip, streamClientReportPdf } = require('../services/exportService');

// GET /api/clients/:clientId/export/json - config only, no files, for quick preview
router.get('/:clientId/export/json', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const configData = await buildClientConfig(req.params.clientId);
  res.json(configData);
}));

// GET /api/clients/:clientId/export/report - formatted PDF report only
router.get('/:clientId/export/report', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  await streamClientReportPdf(req.params.clientId, res);
}));

// GET /api/clients/:clientId/export/zip - full snapshot: config.json + report.pdf + all asset files
router.get('/:clientId/export/zip', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  await streamClientExportZip(req.params.clientId, res);
}));

module.exports = router;

