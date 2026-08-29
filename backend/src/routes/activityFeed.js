const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const activityRepo = require('../db/repositories/activityLogRepo');

// GET /api/activity - global feed across all clients
router.get('/', asyncHandler(async (req, res) => {
  const rows = await activityRepo.getAllActivity();
  res.json({ activity: rows.map(activityRepo.toParsedView) });
}));

module.exports = router;

