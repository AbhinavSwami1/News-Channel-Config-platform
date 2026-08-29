const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const clientsRepo = require('../db/repositories/clientsRepo');
const requireAuth = require('../middleware/requireAuth');
const { logAction } = require('../services/activityLogger');

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  const clients = await clientsRepo.getAllClients();
  res.json({ clients });
}));

router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.id);
  if (!client) throw new AppError('Client not found', 404);
  res.json({ client });
}));

router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    throw new AppError('Client name is required', 400);
  }
  const client = await clientsRepo.createClient(req.body);
  logAction(req, { action: 'client.created', entityType: 'client', entityId: client.id, clientId: client.id, details: { name: client.name } });
  res.status(201).json({ client });
}));

router.put('/:id', requireAuth, asyncHandler(async (req, res) => {
  const existing = await clientsRepo.getClientById(req.params.id);
  if (!existing) throw new AppError('Client not found', 404);

  const updated = await clientsRepo.updateClient(req.params.id, req.body);
  logAction(req, { action: 'client.updated', entityType: 'client', entityId: updated.id, clientId: updated.id, details: { fields: Object.keys(req.body) } });
  res.json({ client: updated });
}));

router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  const existing = await clientsRepo.getClientById(req.params.id);
  if (!existing) throw new AppError('Client not found', 404);

  await clientsRepo.deleteClient(req.params.id);
  logAction(req, { action: 'client.deleted', entityType: 'client', entityId: req.params.id, clientId: req.params.id, details: { name: existing.name } });
  res.json({ success: true });
}));

module.exports = router;

