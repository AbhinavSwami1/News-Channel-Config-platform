const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const config = require('../config');
const clientsRepo = require('../db/repositories/clientsRepo');
const assetsRepo = require('../db/repositories/assetsRepo');
const referenceThumbnailsRepo = require('../db/repositories/referenceThumbnailsRepo');
const upload = require('../middleware/upload');
const requireAuth = require('../middleware/requireAuth');
const { logAction } = require('../services/activityLogger');
const { uploadFileBuffer, deleteFile, getSignedUrl } = require('../services/supabaseStorage');

router.get('/:clientId/assets', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const assets = await assetsRepo.getAssetsForClient(req.params.clientId);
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
  asyncHandler(async (req, res, next) => {
    const client = await clientsRepo.getClientById(req.params.clientId);
    if (!client) return next(new AppError('Client not found', 404));
    if (!config.assetTypes.includes(req.params.assetType)) {
      return next(new AppError(`assetType must be one of: ${config.assetTypes.join(', ')}`, 400));
    }
    next();
  }),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('No file uploaded (field name must be "file")', 400);

    const { filePath } = await uploadFileBuffer({
      clientId: req.params.clientId,
      assetType: req.params.assetType,
      originalName: req.file.originalname,
      buffer: req.file.buffer,
      mimeType: req.file.mimetype
    });

    const asset = await assetsRepo.createAsset({
      client_id: req.params.clientId,
      asset_type: req.params.assetType,
      file_path: filePath,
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

    const signedUrl = await getSignedUrl(asset.file_path);
    res.status(201).json({ asset: { ...asset, url: signedUrl || asset.file_path } });
  })
);

router.delete('/:clientId/assets/:assetId', requireAuth, asyncHandler(async (req, res) => {
  const asset = await assetsRepo.getAssetById(req.params.assetId);
  if (!asset || asset.client_id !== req.params.clientId) {
    throw new AppError('Asset not found for this client', 404);
  }

  await deleteFile(asset.file_path);
  await assetsRepo.deleteAsset(req.params.assetId);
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
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const thumbnails = await referenceThumbnailsRepo.getThumbnailsForClient(req.params.clientId);
  res.json({ thumbnails });
}));

module.exports = router;

