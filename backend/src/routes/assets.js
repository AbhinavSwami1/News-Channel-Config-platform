const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const config = require('../config');
const clientsRepo = require('../db/repositories/clientsRepo');
const assetsRepo = require('../db/repositories/assetsRepo');
const referenceThumbnailsRepo = require('../db/repositories/referenceThumbnailsRepo');
const upload = require('../middleware/upload');
const requireAuth = require('../middleware/requireAuth');
const { logAction } = require('../services/activityLogger');

router.get('/:clientId/assets', requireAuth, asyncHandler(async (req, res) => {
  const client = clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const assets = assetsRepo.getAssetsForClient(req.params.clientId);
  const grouped = {};
  for (const type of config.assetTypes) grouped[type] = [];
  for (const asset of assets) {
    if (!grouped[asset.asset_type]) grouped[asset.asset_type] = [];
    grouped[asset.asset_type].push(asset);
  }

  res.json({ assetsByType: grouped, assetTypes: config.assetTypes });
}));

router.post('/:clientId/assets/:assetType',
  requireAuth,
  (req, res, next) => {
    const client = clientsRepo.getClientById(req.params.clientId);
    if (!client) return next(new AppError('Client not found', 404));
    if (!config.assetTypes.includes(req.params.assetType)) {
      return next(new AppError(`assetType must be one of: ${config.assetTypes.join(', ')}`, 400));
    }
    next();
  },
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('No file uploaded (field name must be "file")', 400);

    const relativePath = path.join(req.params.clientId, req.params.assetType, req.file.filename);
    const asset = assetsRepo.createAsset({
      client_id: req.params.clientId,
      asset_type: req.params.assetType,
      file_path: relativePath.replace(/\\/g, '/'),
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size
    });

    logAction(req, {
      action: 'asset.uploaded',
      entityType: 'asset',
      entityId: asset.id,
      clientId: req.params.clientId,
      details: { asset_type: req.params.assetType, filename: req.file.originalname }
    });

    res.status(201).json({ asset: { ...asset, url: `/uploads/${asset.file_path}` } });
  })
);

router.delete('/:clientId/assets/:assetId', requireAuth, asyncHandler(async (req, res) => {
  const asset = assetsRepo.getAssetById(req.params.assetId);
  if (!asset || asset.client_id !== req.params.clientId) {
    throw new AppError('Asset not found for this client', 404);
  }

  const fullPath = path.join(path.resolve(config.uploadsDir), asset.file_path);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

  assetsRepo.deleteAsset(req.params.assetId);
  logAction(req, {
    action: 'asset.removed',
    entityType: 'asset',
    entityId: req.params.assetId,
    clientId: req.params.clientId,
    details: { asset_type: asset.asset_type, filename: asset.original_name }
  });
  res.json({ success: true });
}));

// GET /api/clients/:clientId/reference-thumbnails
// Read-only gallery of recently scanned video/short thumbnails (from channel scan),
// grouped by category. No files stored -- just the YouTube thumbnail URLs.
router.get('/:clientId/reference-thumbnails', requireAuth, asyncHandler(async (req, res) => {
  const client = clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const thumbnails = referenceThumbnailsRepo.getThumbnailsForClient(req.params.clientId);
  res.json({ thumbnails });
}));

module.exports = router;
