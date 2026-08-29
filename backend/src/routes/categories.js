const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const config = require('../config');
const clientsRepo = require('../db/repositories/clientsRepo');
const categoriesRepo = require('../db/repositories/categoriesRepo');
const requireAuth = require('../middleware/requireAuth');
const { logAction } = require('../services/activityLogger');

router.get('/:clientId/categories', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const categories = await categoriesRepo.getCategoriesForClient(req.params.clientId);
  res.json({ categories, availableCategories: config.categories });
}));

router.post('/:clientId/categories', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const { category_name } = req.body;
  if (!category_name || !config.categories.includes(category_name)) {
    throw new AppError(`category_name must be one of: ${config.categories.join(', ')}`, 400);
  }

  const category = await categoriesRepo.addCategoryToClient(req.params.clientId, category_name);
  logAction(req, { action: 'category.added', entityType: 'category', entityId: category.id, clientId: req.params.clientId, details: { category_name } });
  res.status(201).json({ category });
}));

router.delete('/:clientId/categories/:categoryId', requireAuth, asyncHandler(async (req, res) => {
  const category = await categoriesRepo.getCategoryById(req.params.categoryId);
  if (!category || category.client_id !== req.params.clientId) {
    throw new AppError('Category not found for this client', 404);
  }

  await categoriesRepo.removeCategory(req.params.categoryId);
  logAction(req, { action: 'category.removed', entityType: 'category', entityId: req.params.categoryId, clientId: req.params.clientId, details: { category_name: category.category_name } });
  res.json({ success: true });
}));

module.exports = router;

