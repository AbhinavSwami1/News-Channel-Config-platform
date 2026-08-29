const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const clientsRepo = require('../db/repositories/clientsRepo');
const activityRepo = require('../db/repositories/activityLogRepo');

router.get('/:clientId/activity', asyncHandler(async (req, res) => {
  const client = await clientsRepo.getClientById(req.params.clientId);
  if (!client) throw new AppError('Client not found', 404);

  const rows = await activityRepo.getActivityForClient(req.params.clientId);
  res.json({ activity: rows.map(activityRepo.toParsedView) });
}));

module.exports = router;

