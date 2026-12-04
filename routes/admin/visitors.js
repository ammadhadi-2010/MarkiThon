const express = require('express');
const { requireRole } = require('../../middleware/authGuard');
const { overview } = require('../../controllers/admin/visitors/visitors');
const { activity } = require('../../controllers/admin/visitors/activity');

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/visitors', adminOnly, overview);
router.get('/visitors/:id/activity', adminOnly, activity);

module.exports = router;
